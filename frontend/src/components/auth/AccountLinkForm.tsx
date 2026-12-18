"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { TrainingPage } from "../training/TrainingPage";
import { accountRequest } from "@/lib/accountFlow";
import { useSession } from "./Session";
import styles from "../training/Training.module.css";

export function AccountLinkForm({ kind }: { kind: "verify-email" | "forgot-password" | "reset-password" }) {
  const [token, setToken] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const pending = useRef(false);
  const { user, authenticate } = useSession();
  const router = useRouter();
  const verify = kind === "verify-email";
  const reset = kind === "reset-password";
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const value = new URLSearchParams(window.location.hash.slice(1)).get("token");
      if (value) {
        setToken(value);
        window.history.replaceState(null, "", window.location.pathname);
      }
      setLoaded(true);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    if (reset && password !== form.get("confirmPassword")) {
      setError("Passwords must match.");
      return;
    }
    pending.current = true;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (verify && token) {
        await authenticate("verify-email", { token });
        router.replace("/onboarding");
      } else if (reset) {
        await accountRequest("auth/reset-password", "POST", { token, password });
        window.location.replace("/login");
      } else {
        const response = await accountRequest<{ message: string }>(`auth/${verify ? "resend-verification" : "forgot-password"}`, "POST", { email: form.get("email") });
        setMessage(response.message);
      }
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Please retry.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return <TrainingPage title={verify ? "Verify email" : reset ? "Reset password" : "Forgot password"}>
    <section className={styles.sheet}>
      {!loaded ? <p role="status">Loading…</p> : reset && !token ? <Link href="/forgot-password">Request a new reset link</Link> :
        <form onSubmit={submit} className="grid gap-4">
          {reset ? <>
            <label className="grid gap-2">New password<input type="password" name="password" autoComplete="new-password" minLength={8} maxLength={256} required aria-describedby="reset-password-hint" className="rounded border p-2" /></label>
            <p id="reset-password-hint">Use 8–256 characters.</p>
            <label className="grid gap-2">Confirm password<input type="password" name="confirmPassword" autoComplete="new-password" required maxLength={256} className="rounded border p-2" /></label>
          </> : (!verify || !token) && <label className="grid gap-2">Email address<input name="email" type="email" autoComplete="email" defaultValue={user?.email} required className="rounded border p-2" /></label>}
          <button className={styles.primary + " justify-self-start"} disabled={busy}>{busy ? "Please wait…" : reset ? "Save new password" : verify && token ? "Verify email" : "Send a link"}</button>
          {error && <p role="alert">{error}</p>}
          {message && <p role="status">{message}</p>}
          {error && verify && token && <button type="button" onClick={() => setToken("")} className={styles.link}>Request a new verification link</button>}
          {error && reset && <Link href="/forgot-password">Request a new reset link</Link>}
        </form>}
    </section>
  </TrainingPage>;
}
