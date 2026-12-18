import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { Router, type RequestHandler } from "express";
import { AuthWindow } from "./authWindow.js";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";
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
  }).select("email emailVerifiedAt");
  if (!user) {
    res.status(401).json({ error: "Please log in" });
    return;
  }
  res.locals.user = { id: user.id, email: user.email, verified: Boolean(user.emailVerifiedAt) };
  next();
};

export function authRouter() {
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
    limit: 10, windowMs, skipSuccessfulRequests: true,
    message: { error: "Too many attempts. Try again later." }
  });

  function credentials(register: boolean): RequestHandler {
    return async (req, res) => {
      const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
      const password = req.body?.password;
      if (email.length > 254 || !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email)) {
        res.status(400).json({ error: "Enter a valid email address" });
        return;
      }
      if (typeof password !== "string" || !password.length || password.length > 256) {
        res.status(400).json({ error: "Enter a password up to 256 characters" });
        return;
      }
      if (register && ([...password].length < 8 || !password.trim())) {
        res.status(400).json({ error: "Use a password of 8 to 256 characters" });
        return;
      }

      const token = randomBytes(32).toString("hex");
      const session = { sessionHash: digest(token), sessionExpiresAt: new Date(Date.now() + lifetime) };
      let user;
      if (register) {
        const salt = randomBytes(16).toString("hex");
        const key = await derive(password, salt);
        try {
          user = await User.create({ email, passwordHash: salt + ":" + key.toString("hex"), ...session });
        } catch (error) {
          if (error instanceof Error && "code" in error && error.code === 11000) {
            res.status(409).json({ error: "Email already registered" });
            return;
          }
          throw error;
        }
      } else {
        const account = await User.findOne({ email }).select("+passwordHash");
        const [salt, hash] = account?.passwordHash.split(":") ?? [randomBytes(16).toString("hex"), ""];
        const key = await derive(password, salt);
        if (!account || !timingSafeEqual(key, Buffer.from(hash, "hex"))) {
          res.status(401).json({ error: "Incorrect email or password" });
          return;
        }
        user = await User.findByIdAndUpdate(account._id, { $set: session }, { returnDocument: "after" });
        if (!user) {
          res.status(401).json({ error: "Please log in again" });
          return;
        }
      }
      res.cookie(cookieName, token, { ...cookieOptions, maxAge: lifetime });
      res.status(register ? 201 : 200).json({ user: { id: user.id, email: user.email, verified: Boolean(user.emailVerifiedAt) } });
    };
  }

  router.post("/register", attempts, credentials(true));
  router.post("/login", attempts, credentials(false));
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
