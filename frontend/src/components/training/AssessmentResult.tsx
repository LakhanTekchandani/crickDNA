"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useSession } from "../auth/Session";
import { accountRequest } from "@/lib/accountFlow";
import { clearAssessmentDraft, confirmedAssessment, type AssessmentSummary } from "@/lib/assessmentDraft";
import { getProgramPreview } from "@/lib/training";
import styles from "./Training.module.css";

export function AssessmentResult() {
  const { user, loading } = useSession();
  const [result, setResult] = useState<AssessmentSummary | null>();
  const [consent, setConsent] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);
  useEffect(() => {
    function readResult() {
      setResult(confirmedAssessment());
      setConsent(false);
      setSaved(false);
      setError("");
    }
    const frame = requestAnimationFrame(readResult);
    window.addEventListener("crickdna-clear-private-state", readResult);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("crickdna-clear-private-state", readResult);
    };
  }, []);
  if (result === undefined) return <p role="status">Loading your result…</p>;
  if (!result) return <section className={styles.sheet + " space-y-4"}>
    <h2>No current assessment result</h2>
    <p>Finish an assessment to see your recommendation here.</p>
    <Link href="/assessment/chat" className={styles.primary}>Start assessment</Link>
  </section>;

  const { role, level, goal, limitation, assessedAt } = result;
  const program = getProgramPreview(result.programSlug);
  const safeToSave = Boolean(user && !user.verificationRequired);
  const retake = () => clearAssessmentDraft();

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!consent || !safeToSave || pending.current) return;
    pending.current = true;
    setSaving(true);
    setError("");
    try {
      const summary = { role, level, goal, limitation };
      const bytes = new TextEncoder().encode(JSON.stringify({ ...summary, assessedAt }));
      const hash = await crypto.subtle.digest("SHA-256", bytes);
      const key = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join("");
      await accountRequest("assessments", "POST", { summary, confirmed: true, consent: true }, { "Idempotency-Key": key });
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your assessment. Please retry.");
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  return <div className="grid gap-6">
    <section className={styles.sheet + " space-y-5"} aria-labelledby="assessment-recommendation">
      <p className={styles.eyebrow}>{program ? "Recommended program" : "Assessment outcome"}</p>
      <h2 id="assessment-recommendation" className={styles.recommendation}>{program?.name ?? "No matching program yet"}</h2>
      <div className="grid gap-5 sm:grid-cols-2">
        <section>
          <h3 className="font-bold">Why this result</h3>
          <p>{program ? `Your priority at ${level.toLowerCase()} level is ${goal.toLowerCase()}. ${program.focus}` :
            "The current catalog covers batting power and speed between wickets for batters. A program for your role and priority is still in development."}</p>
        </section>
        <section>
          <h3 className="font-bold">What led to this recommendation</h3>
          <ul className="list-disc pl-5"><li>Role: {role}</li><li>Playing level: {level}</li><li>Training goal: {goal}</li></ul>
        </section>
        <section>
          <h3 className="font-bold">What this program targets</h3>
          <p>{program?.outcomes ?? "Browse the active programs to see which training goals they cover."}</p>
        </section>
        <section>
          <h3 className="font-bold">Important considerations</h3>
          <p>{limitation}. Update your assessment if this changes. Workout eligibility is checked again before training.</p>
        </section>
      </div>
      <section className="space-y-3">
        <h3 className="font-bold">Next action</h3>
        {loading ? <p role="status">Checking your session…</p> :
          !user ? <>
            <Link href="/signup?from=assessment-result" className={styles.primary}>Create a free account</Link>
            <p>You can review your assessment answers during onboarding and choose whether to save this result.</p>
            <Link href="/login?from=assessment-result" className={styles.link}>Already registered? Log in</Link>
          </> : user.verificationRequired ? <Link href="/verify-email" className={styles.primary}>Verify email to save</Link> :
            <Link href={program ? `/training?program=${program.slug}#training-access` : "/training"} className={styles.primary}>
              {program ? "Start recommended program" : "Explore training programs"}
            </Link>}
      </section>
      <nav className={styles.actions} aria-label="Assessment options">
        {program && <Link className={styles.link} href={`/training/${program.slug}`}>View program</Link>}
        <Link className={styles.link} href="/training">Explore other programs</Link>
        <Link className={styles.link} href="/assessment/chat" onClick={retake}>Retake assessment</Link>
      </nav>
    </section>
    {safeToSave && <section className={styles.sheet + " space-y-3"}>
      <h2>Save to your dashboard</h2>
      {saved ? <p role="status">Assessment saved. <Link href="/dashboard" className={styles.link}>View dashboard</Link></p> :
        <form className="grid gap-3" onSubmit={save}>
          <label className="flex items-start gap-2">
            <input type="checkbox" checked={consent} disabled={saving} onChange={event => setConsent(event.target.checked)} />
            <span>I agree to save my confirmed summary, including my injury consideration, to my account. The chat transcript stays in this tab.</span>
          </label>
          <button type="submit" className={styles.primary + " justify-self-start"} disabled={!consent || saving}>
            {saving ? "Saving…" : "Save assessment"}
          </button>
          {error && <p role="alert">{error}</p>}
        </form>}
    </section>}
  </div>;
}
