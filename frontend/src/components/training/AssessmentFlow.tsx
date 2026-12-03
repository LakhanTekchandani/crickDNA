"use client";

import styles from "./Training.module.css";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { evaluate, type Answers } from "@/lib/assessment";

const key = "crickdna-assessment-preview-v1";
let memory: Answers = [];

function readDraft() {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return memory;
    const data: unknown = JSON.parse(raw);
    if (Array.isArray(data) && data.length <= 8 && data.every(a => typeof a === "string" && a.length <= 600)) return data as Answers;
  } catch { /* The current page still works with browser storage disabled. */ }
  return memory;
}

export function AssessmentFlow({ signup = false }: { signup?: boolean }) {
  const [answers, setAnswers] = useState<Answers | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [message, setMessage] = useState("");
  useEffect(() => {
    // Load the tab's draft after hydration so the server never handles guest answers.
    const frame = requestAnimationFrame(() => setAnswers(readDraft()));
    return () => cancelAnimationFrame(frame);
  }, []);
  function save(next: Answers) {
    memory = next;
    try {
      if (next.length) sessionStorage.setItem(key, JSON.stringify(next));
      else sessionStorage.removeItem(key);
    } catch { /* Use the in-memory copy for client navigation. */ }
    setAnswers(next);
    requestAnimationFrame(() => {
      const heading = panel.current?.querySelector("h2");
      if (heading) {
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
        if (heading.getBoundingClientRect().top < 80 || heading.getBoundingClientRect().bottom > window.innerHeight) {
          heading.scrollIntoView({ block: "start" });
        }
      }
    });
    setMessage("");
  }
  if (!answers) return <p role="status">Loading your assessment…</p>;
  const state = evaluate(answers);
  const { program, role, level, goal, limitation } = state;
  const redo = <button type="button" className={styles.link} onClick={() => save([])}>Redo assessment</button>;
  const profile = (
    <dl className={styles.profile}>
      {Object.entries({ Role: role, Level: level, Goal: goal, "Injury consideration": limitation }).map(([label, value]) => (
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
      ))}
    </dl>
  );
  if (signup) return (
    <section className={styles.sheet + " space-y-5"}>
      {program ? <>
        <h2>Your athlete profile preview</h2>
        {profile}<p>Selected program · {program.name}</p>
        <p>These answers are held in this tab. Account creation and program enrollment will become available when signup is connected.</p>
        <Link className={styles.link} href="/assessment">Back to my result</Link>
      </> : <><p>Complete the assessment to preview your athlete profile.</p><Link className={styles.link} href="/assessment">Start assessment</Link></>}
    </section>
  );

  function answer(value: string) {
    if (state.choices.includes(value) && value === "Let me start again") save([]);
    else if (value.trim() && answers) save([...answers, value.trim()]);
  }
  return (
    <div className="space-y-6">
      <p className={styles.note}>Guided preview · Your answers stay in this tab. Leave out names and contact details.</p>
      <div className={styles.sheet + " space-y-5"}>
        {state.history.length > 0 && <details key={answers.length}><summary>Your conversation</summary>
          <ol className="mt-4 space-y-4">{state.history.map(({ question, answer }) => <li key={question}><p>{question}</p><p className={styles.reply}>{answer}</p></li>)}</ol>
        </details>}
        <div ref={panel} aria-live="polite" className="space-y-4">
          {state.paused ? <>
            <h2>Assessment paused</h2>
            <p>Because you reported current pain, injury or uncertainty, a physiotherapist can help assess what training is appropriate before you begin.</p>{redo}
          </> : program ? <>
            <p className={styles.eyebrow}>Recommended program</p>
            <h2 className={styles.recommendation}>{program.name}</h2>
            <Link href={`/training/${program.slug}`} className={styles.link}>View program details</Link>
            <h3 className="font-bold">Why this program</h3><p>Your priority as a {level.toLowerCase()} batter is {goal.toLowerCase()}. {program.focus}</p>
            <h3 className="font-bold">What led to this recommendation</h3>{profile}
            <h3 className="font-bold">What this program targets</h3><p>{program.outcomes}</p>
            <h3 className="font-bold">Important considerations</h3><p>{limitation}. Reassess if your circumstances change.</p>

            <div className={styles.actions}><Link className={styles.primary} href="/signup">Preview free signup</Link>{redo}</div>
          </> : state.confirmed ? <>
            <h2>No matching program yet</h2>
            <p>The current catalog covers batting power and running speed for batters. We don’t have a program for your confirmed role and priority yet.</p>
            <div className={styles.actions}><Link href="/training" className={styles.link}>Explore available programs</Link>{redo}</div>
          </> : <>
            <h2 id="assessment-question">{state.question}</h2>
            {state.choices.length ? <div className={styles.choices}>{state.choices.map(choice => (
              <button key={choice} className={styles.choice} onClick={() => answer(choice)}>{choice}</button>
            ))}</div> : <form className="space-y-3" onSubmit={e => { e.preventDefault(); answer(message); }}>
              <textarea aria-labelledby="assessment-question" placeholder="For example, I’m a club opener and I’m slow on the first run." required maxLength={600} value={message} onChange={e => setMessage(e.target.value)} rows={3} />
              <div className={styles.actions}>
                <button className={styles.primary} disabled={!message.trim()}>Continue</button>
                <small>{message.length} / 600</small>
              </div>
            </form>}
          </>}
        </div>
      </div>
    </div>
  );
}
