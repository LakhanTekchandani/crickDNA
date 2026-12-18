import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { Router, type RequestHandler, type Response } from "express";
import { AuthWindow } from "./authWindow.js";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import { accountPolicy, mailConfigured, passwordProblem, sendAccountLink } from "./accountDelivery.js";
import { currentPolicyVersion } from "./onboardingSpec.js";
import { User } from "./user.js";

const lifetime = 7 * 24 * 60 * 60 * 1000;
const production = process.env.NODE_ENV === "production";
const cookieName = production ? "__Host-crickdna" : "crickdna";
const cookieOptions = { httpOnly: true, secure: production, sameSite: "lax", path: "/" } as const;

function derive(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 },
      (error, key) => error ? reject(error) : resolve(key));
  });
}

function digest(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function readSession(header = "") {
  const prefix = cookieName + "=";
  const token = header.split(/;\s*/).find(item => item.startsWith(prefix))?.slice(prefix.length);
  return token && /^[a-f0-9]{64}$/.test(token) ? digest(token) : null;
}

export const requireUser: RequestHandler = async (req, res, next) => {
  const sessionHash = readSession(req.headers.cookie);
  const user = sessionHash && await User.findOne({
    sessionHash, sessionExpiresAt: { $gt: new Date() }
  }).select("email fullName emailVerifiedAt accountVersion");
  if (!user) {
    res.status(401).json({ error: "Please log in" });
    return;
  }
  res.locals.user = sessionUser(user);
  next();
};

function sessionUser(user: { id: string; email: string; fullName?: string | null; emailVerifiedAt?: Date | null; accountVersion?: number | null }) {
  return { id: user.id, email: user.email, fullName: user.fullName,
    verified: Boolean(user.emailVerifiedAt), verificationRequired: Boolean(user.accountVersion && !user.emailVerifiedAt) };
}

export const requireVerified: RequestHandler = (_req, res, next) => {
  if (res.locals.user.verificationRequired) return res.status(403).json({ error: "Verify your email to continue." });
  next();
};

const normalizeEmail = (value: unknown) => typeof value === "string" ? value.trim().toLowerCase() : "";
const validEmail = (email: string) => email.length <= 254 && /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email);
const opaqueToken = (value: unknown): value is string => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
const publicResponse = { message: "If this email can receive a link, check your inbox. You can also log in or request a new link." };

function createSession() {
  const token = randomBytes(32).toString("hex");
  return { token, session: { sessionHash: digest(token), sessionExpiresAt: new Date(Date.now() + lifetime) } };
}

async function deliver(email: string, kind: "verification" | "reset", origin: string) {
  const prefix = kind === "verification" ? "verify" : "reset";
  const token = randomBytes(32).toString("hex");
  const now = new Date();
  const filter = {
    email,
    ...(kind === "verification" ? { emailVerifiedAt: null } : {}),
    $or: [{ [prefix + "SentAt"]: { $lt: new Date(now.valueOf() - 60_000) } }, { [prefix + "SentAt"]: { $exists: false } }],
  };
  const account = await User.findOneAndUpdate(filter, { $set: {
    [prefix + "Hash"]: digest(token),
    [prefix + "ExpiresAt"]: new Date(now.valueOf() + (kind === "verification" ? 30 : 20) * 60_000),
    [prefix + "SentAt"]: now,
  } }, { returnDocument: "after" });
  if (!account) return;
  try {
    await sendAccountLink(email, kind, token, origin);
  } catch {
    await User.updateOne({ _id: account._id, [prefix + "Hash"]: digest(token) }, {
      $unset: { [prefix + "Hash"]: 1, [prefix + "ExpiresAt"]: 1, [prefix + "SentAt"]: 1 },
    });
    console.warn("Account email delivery failed");
  }
}

async function checkNewPassword(password: unknown, res: Response) {
  if (typeof password !== "string") {
    res.status(400).json({ error: "Enter a password." });
    return false;
  }
  try {
    const problem = await passwordProblem(password);
    if (problem) {
      res.status(400).json({ error: problem });
      return false;
    }
    return true;
  } catch {
    res.status(503).json({ error: "Password screening is unavailable. Please retry." });
    return false;
  }
}

export async function confirmAccountPassword(id: string, password: unknown) {
  if (typeof password !== "string" || !password.length || password.length > 256) return false;
  const account = await User.findById(id).select("+passwordHash");
  if (!account) return false;
  const [salt, hash] = account.passwordHash.split(":");
  const key = await derive(password, salt);
  const stored = Buffer.from(hash, "hex");
  return stored.length === key.length && timingSafeEqual(key, stored);
}

export function clearSessionCookie(res: Response) {
  res.clearCookie(cookieName, cookieOptions);
}

export function authRouter(origin: string) {
  const router = Router();
  const windowMs = 15 * 60_000;
  const attempts = rateLimit({
    standardHeaders: "draft-7", legacyHeaders: false,
    keyGenerator: req => {
      const address = ipKeyGenerator(req.ip || req.socket.remoteAddress || "unknown");
      return Math.floor(Date.now() / windowMs) + ":" + digest(address);
    },
    store: {
      async increment(key) {
        const resetTime = new Date((Number(key.split(":")[0]) + 1) * windowMs);
        const row = await AuthWindow.findOneAndUpdate(
          { _id: key },
          { $inc: { hits: 1 }, $setOnInsert: { expiresAt: resetTime } },
          { upsert: true, returnDocument: "after" }
        );
        return { totalHits: row.hits, resetTime };
      },
      async decrement(key) {
        await AuthWindow.updateOne({ _id: key, hits: { $gt: 0 } }, { $inc: { hits: -1 } });
      },
      async resetKey(key) { await AuthWindow.deleteOne({ _id: key }); }
    },
    limit: 15, windowMs,
    message: { error: "Too many attempts. Try again later." }
  });

  router.get("/config", (_req, res) => res.json({ ...accountPolicy(), signupAvailable: mailConfigured() }));

  router.post("/register", attempts, async (req, res) => {
    const email = normalizeEmail(req.body?.email);
    const fullName = typeof req.body?.fullName === "string" ? req.body.fullName.trim() : "";
    const { password, termsAccepted, privacyAcknowledged } = req.body ?? {};
    if (!validEmail(email) || [...fullName].length < 2 || [...fullName].length > 100 ||
        termsAccepted !== true || privacyAcknowledged !== true) {
      return res.status(400).json({ error: "Enter your name, a valid email and accept both notices." });
    }
    const policy = accountPolicy();
    if (!mailConfigured() || !policy.terms || !policy.privacy) {
      return res.status(503).json({ error: "Registration is temporarily unavailable." });
    }
    if (!await checkNewPassword(password, res)) return;
    const salt = randomBytes(16).toString("hex");
    const key = await derive(password, salt);
    const acknowledgement = { version: currentPolicyVersion, acceptedAt: new Date() };
    try {
      await User.create({
        email, fullName, role: "player", accountVersion: 1,
        passwordHash: salt + ":" + key.toString("hex"),
        termsAcceptance: acknowledgement, privacyAcknowledgement: acknowledgement,
      });
    } catch (error) {
      if (!(error instanceof Error && "code" in error && error.code === 11000)) throw error;
    }
    await deliver(email, "verification", origin);
    res.status(202).json(publicResponse);
  });

  router.post("/login", attempts, async (req, res) => {
    const email = normalizeEmail(req.body?.email);
    const password = req.body?.password;
    if (!validEmail(email) || typeof password !== "string" || !password.length || password.length > 256) {
      return res.status(401).json({ error: "Incorrect email or password" });
    }
    const account = await User.findOne({ email }).select("+passwordHash");
    const [salt, hash] = account?.passwordHash.split(":") ?? [randomBytes(16).toString("hex"), ""];
    const key = await derive(password, salt);
    const stored = Buffer.from(hash, "hex");
    if (!account || stored.length !== key.length || !timingSafeEqual(key, stored)) {
      return res.status(401).json({ error: "Incorrect email or password" });
    }
    const { token, session } = createSession();
    // Match the verified hash so a concurrent reset cannot reissue an old session.
    const user = await User.findOneAndUpdate({ _id: account._id, passwordHash: account.passwordHash }, { $set: session }, { returnDocument: "after" });
    if (!user) return res.status(401).json({ error: "Incorrect email or password" });
    res.cookie(cookieName, token, { ...cookieOptions, maxAge: lifetime });
    res.json({ user: sessionUser(user) });
  });

  router.post("/resend-verification", attempts, async (req, res) => {
    const email = normalizeEmail(req.body?.email);
    if (!mailConfigured()) return res.status(503).json({ error: "Email delivery is unavailable. Please retry." });
    if (validEmail(email)) await deliver(email, "verification", origin);
    res.status(202).json(publicResponse);
  });
  router.post("/forgot-password", attempts, async (req, res) => {
    const email = normalizeEmail(req.body?.email);
    if (!mailConfigured()) return res.status(503).json({ error: "Email delivery is unavailable. Please retry." });
    if (validEmail(email)) await deliver(email, "reset", origin);
    res.status(202).json(publicResponse);
  });

  router.post("/verify-email", attempts, async (req, res) => {
    const token = req.body?.token;
    if (!opaqueToken(token)) return res.status(400).json({ error: "The verification link expired or is invalid. Request a new link." });
    const next = createSession();
    const user = await User.findOneAndUpdate({ verifyHash: digest(token), verifyExpiresAt: { $gt: new Date() } }, {
      $set: { ...next.session, emailVerifiedAt: new Date() },
      $unset: { verifyHash: 1, verifyExpiresAt: 1, verifySentAt: 1 },
    }, { returnDocument: "after" });
    if (!user) return res.status(400).json({ error: "The verification link expired or is invalid. Request a new link." });
    res.cookie(cookieName, next.token, { ...cookieOptions, maxAge: lifetime });
    res.json({ user: sessionUser(user) });
  });

  router.post("/reset-password", attempts, async (req, res) => {
    const { token, password } = req.body ?? {};
    const invalid = "The reset link expired or is invalid. Request a new link.";
    if (!opaqueToken(token)) return res.status(400).json({ error: invalid });
    const filter = { resetHash: digest(token), resetExpiresAt: { $gt: new Date() } };
    if (!await User.exists(filter)) return res.status(400).json({ error: invalid });
    if (!await checkNewPassword(password, res)) return;
    const salt = randomBytes(16).toString("hex");
    const key = await derive(password, salt);
    const updated = await User.updateOne({ ...filter, resetExpiresAt: { $gt: new Date() } }, {
      $set: { passwordHash: salt + ":" + key.toString("hex") },
      $unset: { resetHash: 1, resetExpiresAt: 1, resetSentAt: 1, sessionHash: 1, sessionExpiresAt: 1 },
    });
    if (!updated.modifiedCount) return res.status(400).json({ error: invalid });
    res.clearCookie(cookieName, cookieOptions).sendStatus(204);
  });

  router.get("/me", requireUser, (_req, res) => {
    res.json({ user: res.locals.user });
  });
  router.post("/logout", async (req, res) => {
    const sessionHash = readSession(req.headers.cookie);
    if (sessionHash) {
      await User.updateOne({ sessionHash }, { $unset: { sessionHash: 1, sessionExpiresAt: 1 } });
    }
    res.clearCookie(cookieName, cookieOptions).sendStatus(204);
  });
  return router;
}
