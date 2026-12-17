"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Mail, Eye, EyeOff, ArrowUpRight } from "lucide-react";
import { useSession } from "./Session";
import { getProgramPreview } from "@/lib/training";
import { accountRequest, rememberDestination } from "@/lib/accountFlow";
import styles from "./Account.module.css";

export function AuthForm({ signup = false }: { signup?: boolean }) {
  const { user, loading, authenticate } = useSession();
  const router = useRouter();
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [policy, setPolicy] = useState<{ terms: string | null; privacy: string | null; signupAvailable: boolean }>();
  const [policyError, setPolicyError] = useState(false);
  const pending = useRef(false);
  useEffect(() => {
    if (signup) void accountRequest<typeof policy>("auth/config").then(setPolicy, () => setPolicyError(true));
  }, [signup]);
  const action = signup ? "Create account" : "Log in";
  const alternate = signup ? "/login" : "/signup";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email")).trim();
    const password = String(data.get("password"));
    if (signup && password !== data.get("confirmPassword")) {
      setError("Passwords must match.");
      return;
    }
    pending.current = true;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const next = rememberDestination();
      if (signup) {
        const result = await accountRequest<{ message: string }>("auth/register", "POST", {
          email, password, fullName: String(data.get("fullName")),
          termsAccepted: data.has("termsAccepted"), privacyAcknowledged: data.has("privacyAcknowledged"),
        });
        setMessage(result.message);
      } else {
        const account = await authenticate("login", { email, password });
        if (account?.verificationRequired) {
          router.replace("/verify-email");
        } else {
          const profile = await accountRequest<{ completed: boolean }>("profile/draft").catch(() => null);
          router.replace(profile && !profile.completed ? "/onboarding" : next);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <main className={styles.account}>
      <header>
        <Link href="/">CrickDNA</Link>
        <Link href="/">
          Back to home <ArrowUpRight size={17} className="inline" aria-hidden />
        </Link>
      </header>
      <div className={styles.grid + " " + (signup ? styles.signup : "")}>
        <section>
          {user ? (
            <div className="space-y-5">
              <h1>Signed in</h1>
              <p className="break-all">{user.email}</p>
              <Link className={styles.primary} href={user.verificationRequired ? "/verify-email" : "/onboarding"}>
                {user.verificationRequired ? "Verify email" : "Continue to profile"}
              </Link>
            </div>
          ) : (
            <form onSubmit={submit} className="grid gap-5">
              <h1>{signup ? "Create your account" : "Welcome back"}</h1>
              {signup && <label className="grid gap-2 font-semibold">Full name
                <input className="rounded-lg px-4" name="fullName" autoComplete="name" required minLength={2} maxLength={100} />
              </label>}
              <label className="grid gap-2 font-semibold">
                Email address
                <div className="relative">
                  <Mail aria-hidden size={18} className="absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    name="email"
                    type="email"
                    required
                    maxLength={254}
                    autoComplete="email"
                    className="rounded-lg pl-12 pr-3"
                  />
                </div>
              </label>
              <div>
                <label htmlFor="password" className="font-semibold">
                  Password
                </label>
                <div className="relative mt-2">
                  <input
                    id="password"
                    name="password"
                    type={visible ? "text" : "password"}
                    required
                    minLength={signup ? 8 : 1}
                    maxLength={256}
                    autoComplete={signup ? "new-password" : "current-password"}
                    aria-describedby={signup ? "hint" : undefined}
                    className="rounded-lg pl-4 pr-14"
                  />
                  <button
                    type="button"
                    onClick={() => setVisible(!visible)}
                    aria-label={visible ? "Hide password" : "Show password"}
                    className="absolute inset-y-0 right-0 px-4"
                  >
                    {visible ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
                {signup && (
                  <p id="hint" className="mt-2 text-[0.8125rem] text-stone-200">
                    Use 8–256 characters.
                  </p>
                )}
              </div>
              {signup ? (
                <>
                  <label className="grid gap-2 font-semibold">Confirm password
                    <input className="rounded-lg px-4" name="confirmPassword" type={visible ? "text" : "password"} autoComplete="new-password" required maxLength={256} />
                  </label>
                  {policy?.terms && policy.privacy && policy.signupAvailable ? (
                    <div className="grid gap-3">
                      <label className="flex items-start gap-2"><input name="termsAccepted" type="checkbox" required /> <span>I accept the <a className="underline" href={policy.terms} target="_blank" rel="noreferrer">Terms</a>.</span></label>
                      <label className="flex items-start gap-2"><input name="privacyAcknowledged" type="checkbox" required /> <span>I acknowledge the <a className="underline" href={policy.privacy} target="_blank" rel="noreferrer">Privacy Notice</a>.</span></label>
                    </div>
                  ) : <p role="status">{policy || policyError ? "Registration is temporarily unavailable." : "Loading registration notices…"}</p>}
                </>
              ) : <Link className="underline" href="/forgot-password">Forgot password?</Link>}
              {message && <p role="status">{message} If you took an assessment, return to this tab after verifying to keep your result. <Link className="underline" href="/verify-email">Resend verification</Link></p>}
              {error && (
                <p role="alert" className="text-red-200">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={busy || loading || (signup && (!policy?.terms || !policy.privacy || !policy.signupAvailable))}
                className={styles.primary}
              >
                {busy ? "Please wait…" : action} <ArrowUpRight size={18} />
              </button>
              <p>
                {signup ? "Already registered? " : "New to CrickDNA? "}
                <Link
                  className="font-semibold underline underline-offset-4"
                  href={alternate}
                  onClick={(event) => {
                    const query = new URLSearchParams(window.location.search);
                    const from = query.get("from");
                    if (from === "assessment" || from === "assessment-result" || from === "training") {
                      event.preventDefault();
                      const program = getProgramPreview(query.get("program"));
                      router.push(`${alternate}?from=${from}${from === "training" && program ? "&program=" + program.slug : ""}`);
                    }
                  }}
                >
                  {signup ? "Log in" : "Create a free account"}
                </Link>
              </p>
            </form>
          )}
        </section>
        <div className={styles.art} aria-hidden>
          {signup ? (
            ["/boundary.webp", "/nets-1.webp", "/nets-0.webp"].map((src) => (
              <div key={src} className={styles.print}>
                <Image
                  src={src}
                  fill
                  alt=""
                  sizes="(max-width:760px) 180px, 38vw"
                />
              </div>
            ))
          ) : (
            <div
              className={styles.card}
              onPointerMove={(event) => {
                if (matchMedia("(prefers-reduced-motion: reduce)").matches)
                  return;
                const card = event.currentTarget;
                const box = card.getBoundingClientRect();
                const x = (event.clientX - box.left) / box.width;
                const y = (event.clientY - box.top) / box.height;
                card.style.transform =
                  "rotate(-5deg) rotateY(" +
                  (x - 0.5) * 24 +
                  "deg) rotateX(" +
                  (0.5 - y) * 24 +
                  "deg)";
                card.style.setProperty("--shine", x * 100 + "%");
              }}
              onPointerLeave={(e) => {
                e.currentTarget.style.removeProperty("transform");
                e.currentTarget.style.removeProperty("--shine");
              }}
            >
              <Image
                src="/player-0.webp"
                alt=""
                fill
                preload
                sizes="(max-width:760px) 180px, 38vw"
              />
              <b>CrickDNA</b>
              <strong>
                Arya Sharma<small>Top-order batter</small>
              </strong>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
