"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import styles from "./Training.module.css";

type Turn =
  | { action: "ask"; key: string; question: string }
  | { action: "recommend"; program: { name: string; slug: string }; message: string }
  | { action: "pause" | "no-match"; message: string };

export function MemberTrainer({ program }: { program?: string }) {
  const [turn, setTurn] = useState<Turn>();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function next(updated: Record<string, string>) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/trainer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({ answers: updated, program }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Could not continue. Please retry.");
      setTurn(payload);
      setAnswers(updated);
      setDraft("");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not continue. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (turn?.action === "ask" && draft.trim()) {
      void next({ ...answers, [turn.key]: draft.trim() });
    }
  }

  return (
    <div className="grid gap-4">
      <p>Your answers help the AI Trainer choose a program. Keep names, contact details and private medical details out of your answers.</p>
      {!turn ? (
        <button className={styles.primary + " justify-self-start"} disabled={busy} onClick={() => next({})}>Start trainer intake</button>
      ) : turn.action === "ask" ? (
        <>
          <h3 aria-live="polite">{turn.question}</h3>
          {turn.key === "readiness" ? (
            <div className="flex flex-wrap gap-3">
              <button className={styles.primary} disabled={busy} onClick={() => next({ ...answers, readiness: "ready" })}>No current limitation</button>
              <button className={styles.link} disabled={busy} onClick={() => next({ ...answers, readiness: "pause" })}>Yes, or I’m unsure</button>
            </div>
          ) : turn.key === "role" ? (
            <div className="flex flex-wrap gap-3">
              {["Batter", "Bowler", "Wicketkeeper", "All-rounder"].map(role => (
                <button key={role} className={styles.primary} disabled={busy} onClick={() => next({ ...answers, role })}>{role}</button>
              ))}
            </div>
          ) : (
            <form className="grid gap-3" onSubmit={submit}>
              <label className="grid gap-2">
                Your answer
                <textarea className="rounded border border-stone-400 bg-white p-3 text-stone-900" rows={3} required maxLength={600} value={draft} onChange={event => setDraft(event.target.value)} disabled={busy} />
              </label>
              <button className={styles.primary + " justify-self-start"} disabled={busy || !draft.trim()}>Continue</button>
            </form>
          )}
        </>
      ) : (
        <div className="grid justify-items-start gap-3" aria-live="polite">
          {turn.action === "recommend" && <h3>{turn.program.name}</h3>}
          <p>{turn.message}</p>
          {turn.action === "recommend" && <Link className={styles.link} href={`/training/${turn.program.slug}`}>Review program details</Link>}
        </div>
      )}
      {busy && <p role="status">Getting the next step…</p>}
      {error && <p role="alert">{error}</p>}
      {turn && <button className={styles.link + " justify-self-start"} disabled={busy} onClick={() => next({})}>Start over</button>}
    </div>
  );
}
