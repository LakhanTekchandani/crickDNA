"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { evaluate, type Answers } from "@/lib/assessment";

const key = "crickdna-assessment-preview-v1";
const button = "rounded-lg bg-emerald-400 px-4 py-3 font-semibold text-slate-950";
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
    setMessage("");
  }
  if (!answers) return <p role="status">Loading your assessment…</p>;
  const state = evaluate(answers);
  const { program, role, level, goal, limitation } = state;
  const redo = <button type="button" className="text-emerald-300 underline" onClick={() => save([])}>Redo assessment</button>;
  const profile = (
    <dl className="grid gap-4 sm:grid-cols-2">
      {Object.entries({ Role: role, Level: level, Goal: goal, "Injury consideration": limitation }).map(([label, value]) => (
        <div key={label}><dt className="text-sm text-slate-400">{label}</dt><dd>{value}</dd></div>
      ))}
    </dl>
  );
  if (signup) return (
    <section className="glass-panel space-y-5 rounded-2xl p-6">
      {program ? <>
        <h2 className="text-xl font-semibold">Your athlete profile preview</h2>
        {profile}<p>Selected program · {program.name}</p>
        <p>These answers are held in this tab. Account creation and program enrollment will become available when signup is connected.</p>
        <Link className="text-emerald-300 underline" href="/assessment">Back to my result</Link>
      </> : <><p>Complete the assessment to preview your athlete profile.</p><Link className="text-emerald-300 underline" href="/assessment">Start assessment</Link></>}
    </section>
  );

  function answer(value: string) {
    if (state.choices.includes(value) && value === "Let me start again") save([]);
    else if (value.trim() && answers) save([...answers, value.trim()]);
  }
  return (
    <div className="space-y-6">
      <p className="text-slate-300">Guided preview of the AI assessment. Responses follow local rules. Your answers stay in this tab. Please leave out names and contact details.</p>
      <div className="glass-panel space-y-5 rounded-2xl p-6">
        {state.history.length > 0 && <details><summary className="cursor-pointer text-emerald-300">Your conversation</summary>
          <ol className="mt-4 space-y-4">{state.history.map(({ question, answer }) => <li key={question}><p>{question}</p><p className="break-words text-emerald-200">{answer}</p></li>)}</ol>
        </details>}
        <div aria-live="polite" className="space-y-4">
          {state.paused ? <>
            <h2 className="text-xl font-bold">Assessment paused</h2>
            <p>Because you reported current pain, injury or uncertainty, a physiotherapist can help assess what training is appropriate before you begin.</p>{redo}
          </> : program ? <>
            <h2 className="text-2xl font-bold text-amber-300">{program.name}</h2>
            <h3 className="font-bold">Why this program</h3><p>Your priority as a {level.toLowerCase()} batter is {goal.toLowerCase()}. {program.focus}</p>
            <h3 className="font-bold">What led to this recommendation</h3>{profile}
            <h3 className="font-bold">What this program targets</h3><p>{program.outcomes}</p>
            <h3 className="font-bold">Important considerations</h3><p>{limitation}. Reassess if your circumstances change.</p>
            <h3 className="font-bold">Next action</h3>
            <div className="flex flex-wrap items-center gap-5"><Link className={button} href="/signup">Preview free signup</Link>{redo}</div>
          </> : state.confirmed ? <>
            <h2 className="text-xl font-bold">No matching program yet</h2>
            <p>The current catalog covers batting power and running speed for batters. We don’t have a program for your confirmed role and priority yet.</p>
            <div className="flex gap-5"><Link href="/training" className="text-emerald-300 underline">Explore available programs</Link>{redo}</div>
          </> : <>
            <h2 id="assessment-question" className="text-xl font-semibold">{state.question}</h2>
            {state.choices.length ? <div className="flex flex-wrap gap-3">{state.choices.map(choice => (
              <button key={choice} className="rounded-lg border border-emerald-600 px-4 py-3 hover:bg-emerald-900" onClick={() => answer(choice)}>{choice}</button>
            ))}</div> : <form className="space-y-3" onSubmit={e => { e.preventDefault(); answer(message); }}>
              <textarea aria-labelledby="assessment-question" required maxLength={600} value={message} onChange={e => setMessage(e.target.value)} className="w-full rounded-lg border border-slate-600 bg-slate-900 p-3" rows={3} />
              <button className={button + " disabled:opacity-50"} disabled={!message.trim()}>Continue</button>
            </form>}
          </>}
        </div>
      </div>
    </div>
  );
}
