import { createHash } from "node:crypto";

export function accountPolicy() {
  function https(name: string) {
    const value = process.env[name]?.trim();
    const url = value && URL.parse(value);
    return url && url.protocol === "https:" ? url.href : null;
  }
  return { terms: https("CRICKDNA_TERMS_URL"), privacy: https("CRICKDNA_PRIVACY_URL") };
}

export function mailConfigured() {
  return Boolean(process.env.RESEND_API_KEY?.trim() && process.env.CRICKDNA_EMAIL_FROM?.trim());
}

export async function sendAccountLink(email: string, kind: "verification" | "reset", token: string, origin: string) {
  const from = process.env.CRICKDNA_EMAIL_FROM?.trim();
  const key = process.env.RESEND_API_KEY?.trim();
  if (!from || !key) throw new Error("Mail unavailable");
  const url = new URL(kind === "verification" ? "/verify-email" : "/reset-password", origin);
  url.hash = new URLSearchParams({ token }).toString();
  const subject = kind === "verification" ? "Verify your CrickDNA email" : "Reset your CrickDNA password";
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [email], subject, text: `${subject}\n\n${url.href}\n\nIf you did not request this, you can ignore this message.` }),
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error("Mail unavailable");
}

export async function passwordProblem(password: string) {
  if (password.length > 256 || [...password].length < 15 || !password.trim()) {
    return "Use a password of 15 to 256 characters.";
  }
  const sha = createHash("sha1").update(password).digest("hex").toUpperCase();
  const result = await fetch(`https://api.pwnedpasswords.com/range/${sha.slice(0, 5)}`, {
    headers: { "Add-Padding": "true" }, signal: AbortSignal.timeout(4000),
  });
  if (!result.ok) throw new Error("Password screening unavailable");
  const matches = (await result.text()).split(/\r?\n/);
  if (matches.some(line => {
    const [suffix, count] = line.split(":");
    return suffix === sha.slice(5) && Number(count) > 0;
  })) return "Choose a different password. This password appears in known breach data.";
  return null;
}
