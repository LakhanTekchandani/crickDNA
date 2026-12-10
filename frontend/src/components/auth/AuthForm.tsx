"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, ArrowUpRight } from "lucide-react";
import { useSession } from "./Session";
import styles from "@/components/training/Training.module.css";

export function AuthForm({ signup = false }: { signup?: boolean }) {
  const { user, loading, authenticate } = useSession();
  const router = useRouter();
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const action = signup ? "Create account" : "Log in";
  const alternate = signup ? "/login" : "/signup";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await authenticate(signup ? "register" : "login", {
        email: String(data.get("email")).trim(),
        password: String(data.get("password")),
      });
      const fromAssessment =
        new URLSearchParams(window.location.search).get("from") ===
        "assessment";
      router.replace(fromAssessment ? "/assessment" : "/training");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.auth}>
      <section className={styles.sheet}>
        {user ? (
          <div className="space-y-5">
            <h1>Signed in</h1>
            <p className="break-all">{user.email}</p>
            <Link className={styles.primary} href="/training">
              Explore training
            </Link>
          </div>
        ) : (
          <form onSubmit={submit} className="grid gap-5">
            <h1>{signup ? "Create account" : "Welcome back"}</h1>
            <label className="grid gap-2 font-semibold">
              Email address
              <input
                name="email"
                type="email"
                required
                maxLength={254}
                autoComplete="email"
                className="rounded-md border border-[#92988f] bg-[#faf9f5] p-3 font-normal"
              />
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
                  minLength={signup ? 15 : 1}
                  maxLength={256}
                  autoComplete={signup ? "new-password" : "current-password"}
                  aria-describedby={signup ? "hint" : undefined}
                  className="w-full rounded-md border border-[#92988f] bg-[#faf9f5] p-3 pr-14"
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
                <p id="hint" className="mt-2 text-sm text-[#555c55]">
                  Use 15–256 characters. A few unrelated words work well.
                </p>
              )}
            </div>
            {error && (
              <p role="alert" className="text-[#982d2c]">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={busy || loading}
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
                  if (
                    new URLSearchParams(window.location.search).get("from") ===
                    "assessment"
                  ) {
                    event.preventDefault();
                    router.push(alternate + "?from=assessment");
                  }
                }}
              >
                {signup ? "Log in" : "Create a free account"}
              </Link>
            </p>
          </form>
        )}
      </section>
      <div className="relative min-h-40 overflow-hidden lg:min-h-[34rem]">
        <Image
          src={signup ? "/player-3.webp" : "/player-0.webp"}
          preload
          fill
          sizes="(min-width: 1024px) 45vw, 90vw"
          alt=""
          className="object-cover object-[50%_30%]"
        />
      </div>
    </div>
  );
}
