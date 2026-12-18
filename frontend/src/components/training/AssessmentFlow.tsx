"use client";

import ui from "./Coach.module.css";
import Image from "next/image";
import { ArrowRight, MessageSquare, Plus } from "lucide-react";
import { Counter } from "./Counter";
import { useSession } from "@/components/auth/Session";
import styles from "./Training.module.css";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { evaluate, readAssessmentHints } from "@/lib/assessment";
import { accountRequest } from "@/lib/accountFlow";

import { readAssessmentDraft, saveAssessmentDraft } from "@/lib/assessmentDraft";

export function AssessmentFlow({ chat = false }: { chat?: boolean }) {
  const { user } = useSession();
  const [draft, setDraft] = useState<ReturnType<typeof readAssessmentDraft> | null>(null);
  const [recent, setRecent] = useState<ReturnType<typeof readAssessmentDraft>[]>([]);
  const panel = useRef<HTMLDivElement>(null);
  const requestInProgress = useRef(false);
  const requestVersion = useRef(0);
  const [message, setMessage] = useState("");
  const [aiConsent, setAiConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const answerText = useRef("");
  useEffect(() => {
    // Load the tab's draft after hydration so the server never handles guest answers.
    const frame = requestAnimationFrame(() => setDraft(readAssessmentDraft()));
    function clearPrivateState() {
      requestVersion.current++;
      requestInProgress.current = false;
      answerText.current = "";
      setDraft({ answers: [] });
      setRecent([]);
      setMessage("");
      setFailure("");
      setBusy(false);
      setAiConsent(false);
    }
    window.addEventListener("crickdna-clear-private-state", clearPrivateState);
    return () => {
      requestVersion.current++;
      cancelAnimationFrame(frame);
      window.removeEventListener("crickdna-clear-private-state", clearPrivateState);
    };
  }, []);
  function save(next: NonNullable<typeof draft>) {
    saveAssessmentDraft(next.answers, next.hints);
    setDraft(next);
    requestAnimationFrame(() => {
      const heading = panel.current?.querySelector("h2");
      if (heading) {
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
        if (
          heading.getBoundingClientRect().top < 80 ||
          heading.getBoundingClientRect().bottom > window.innerHeight
        ) {
          heading.scrollIntoView({ block: "start" });
        }
      }
    });
    setMessage("");
    setFailure("");
  }
  if (!draft) return <p role="status">Loading your assessment…</p>;
  const { answers, hints } = draft;
  const state = evaluate(answers, hints);
  const canUseAI = chat && Boolean(user && !user.verificationRequired);
  const { program, role, level, goal, limitation } = state;
  const stage = state.paused
    ? "Paused"
    : state.confirmed
      ? "Result"
      : goal
        ? "Confirm"
        : limitation
          ? "Player profile"
          : state.intro
            ? "Readiness"
            : "Your game";
  const redo = (
    <button type="button" className={styles.link} onClick={() => save({ answers: [] })}>
      Redo assessment
    </button>
  );
  const profile = (
    <dl className={styles.profile}>
      {Object.entries({
        Role: role,
        Level: level,
        Goal: goal,
        "Injury consideration": limitation,
      }).map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
  async function answer(value: string, guided = false) {
    const input = value.trim();
    if (!input || requestInProgress.current || answers.length >= 8) return;
    if (state.choices.includes(input) && input === "Let me start again") {
      save({ answers: [] });
    } else if (!answers.length && canUseAI && aiConsent && !guided) {
      requestInProgress.current = true;
      const version = ++requestVersion.current;
      answerText.current = input;
      setBusy(true);
      setFailure("");
      try {
        const response = await accountRequest<{ hints: unknown }>("assessments/interpret", "POST", { opening: input, consent: true });
        if (version !== requestVersion.current) return;
        const interpreted = readAssessmentHints(response.hints);
        if (!interpreted) throw Error("AI could not read your answer. Please try again.");
        save({ answers: [input], hints: interpreted });
      } catch (err) {
        if (version === requestVersion.current) setFailure(err instanceof Error ? err.message : "AI is unavailable. Please try again.");
      } finally {
        if (version === requestVersion.current) {
          requestInProgress.current = false;
          setBusy(false);
        }
      }
    } else save({ answers: [...answers, input], hints });
  }
  function switchChat(next: NonNullable<typeof draft>) {
    if (!draft || requestInProgress.current) return;
    setRecent((previous) =>
      [draft, ...previous]
        .filter((item) => item.answers.length && item !== next)
        .slice(0, 4),
    );
    setAiConsent(false);
    save(next);
  }
  const content = (
    <section className={styles.sheet + " space-y-5"}>
      {state.history.length > 0 && (
        <details open={chat} key={answers.length}>
          <summary>Your conversation</summary>
          <ol className="mt-4 space-y-4">
            {state.history.map(({ question, answer }) => (
              <li key={question}>
                <p>{question}</p>
                <p className={styles.reply}>{answer}</p>
              </li>
            ))}
          </ol>
        </details>
      )}
      <div
        key={answers.length}
        ref={panel}
        aria-live="polite"
        className={styles.step + " space-y-4"}
      >
        {state.paused ? (
          <>
            <h2>Assessment paused</h2>
            <p>
              Because you reported current pain, injury or uncertainty, a
              physiotherapist can help assess what training is appropriate
              before you begin.
            </p>
            {redo}
          </>
        ) : program ? (
          <>
            <div className={styles.result}>
              <strong>
                <Counter value={String(state.history.length)} />
              </strong>{" "}
              answers reviewed
            </div>
            <p className={styles.eyebrow}>Recommended program</p>
            <h2 className={styles.recommendation}>{program.name}</h2>
            <Link href={`/training/${program.slug}`} className={styles.link}>
              View program details
            </Link>
            <h3 className="font-bold">Why this program</h3>
            <p>
              Your priority as a {level.toLowerCase()} batter is{" "}
              {goal.toLowerCase()}. {program.focus}
            </p>
            <h3 className="font-bold">What led to this recommendation</h3>
            {profile}
            <h3 className="font-bold">What this program targets</h3>
            <p>{program.outcomes}</p>
            <h3 className="font-bold">Important considerations</h3>
            <p>{limitation}. Reassess if your circumstances change.</p>

            <div className={styles.actions}>
              {user ? (
                <Link
                  className={styles.primary}
                  href={`/training?program=${program.slug}#training-access`}
                >
                  Start training
                </Link>
              ) : (
                <Link className={styles.primary} href="/signup?from=assessment-result">
                  Create free account
                </Link>
              )}
              <Link className={styles.link} href="/assessment/result">Review assessment result</Link>
              {redo}
            </div>
          </>
        ) : state.confirmed ? (
          <>
            <h2>No matching program yet</h2>
            <p>
              The current catalog covers batting power and running speed for
              batters. We don’t have a program for your confirmed role and
              priority yet.
            </p>
            <div className={styles.actions}>
              <Link href="/training" className={styles.link}>
                Explore available programs
              </Link>
              <Link className={styles.link} href="/assessment/result">Review assessment result</Link>
              {redo}
            </div>
          </>
        ) : (
          <>
            {chat && !answers.length ? (
              <div className={ui.welcome}>
                <Image
                  alt=""
                  src="/red-leather-ball.webp"
                  width={185}
                  height={192}
                />
                <h2 id="assessment-question">What are we improving today?</h2>
                <div className={ui.prompts}>
                  {["More batting power", "Quicker first step"].map(
                    (prompt) => (
                      <button key={prompt} type="button" disabled={busy} onClick={() => void answer(prompt)}>
                        {prompt}
                      </button>
                    ),
                  )}
                </div>
              </div>
            ) : (
              <h2 id="assessment-question">{state.question}</h2>
            )}
            {!answers.length && canUseAI && <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" checked={aiConsent} disabled={busy} onChange={event => {
                setAiConsent(event.target.checked);
                setFailure("");
              }} />
              <span>Let Groq AI interpret my opening answer. Leave out names, contact details and medical details. Later answers stay in this tab.</span>
            </label>}
            {state.choices.length ? (
              <div className={styles.choices}>
                {state.choices.map((choice) => (
                  <button
                    key={choice}
                    className={styles.choice}
                    onClick={() => answer(choice)}
                  >
                    {choice}
                  </button>
                ))}
              </div>
            ) : chat ? (
              <div className={ui.beam}>
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    void answer(message);
                  }}
                >
                  <input
                    aria-label="Tell me about your game"
                    placeholder="Tell me about your game…"
                    maxLength={600}
                    disabled={busy}
                    value={message}
                    onChange={(e) => { setMessage(e.target.value); setFailure(""); }}
                  />
                  <button aria-label="Send" disabled={busy || !message.trim()}>
                    <ArrowRight />
                  </button>
                </form>
              </div>
            ) : (
              <form
                className="space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  answer(message);
                }}
              >
                <textarea
                  aria-labelledby="assessment-question"
                  placeholder="For example, I’m a club opener and I’m slow on the first run."
                  required
                  maxLength={600}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={3}
                />
                <div className={styles.actions}>
                  <button className={styles.primary} disabled={!message.trim()}>
                    Continue
                  </button>
                  <small>{message.length} / 600</small>
                </div>
              </form>
            )}
            {busy && <p role="status">Reading your opening answer…</p>}
            {failure && <div className="space-y-3">
              <p role="alert">{failure}</p>
              <div className={styles.actions}>
                <button type="button" className={styles.link} onClick={() => void answer(answerText.current)}>Retry AI</button>
                <button type="button" className={styles.link} onClick={() => {
                  setAiConsent(false);
                  void answer(answerText.current, true);
                }}>Continue with guided questions</button>
              </div>
            </div>}
          </>
        )}
        {answers.length > 0 && !state.paused && !state.confirmed && (
          <button
            type="button"
            className={styles.link}
            onClick={() => {
              save({ answers: answers.slice(0, -1), hints: answers.length > 1 ? hints : undefined });
              if (answers.length === 1) {
                setMessage(answers[0]);
                setAiConsent(false);
              }
            }}
          >
            ← Previous question
          </button>
        )}
      </div>
    </section>
  );
  if (!chat)
    return (
      <div className={styles.flow}>
        <aside>
          <strong>Your assessment</strong>
          <p>Pick your next training focus.</p>
          {!state.paused && (
            <ol>
              {[
                "Your game",
                "Readiness",
                "Player profile",
                "Confirm",
                "Result",
              ].map((item) => (
                <li
                  key={item}
                  aria-current={item === stage ? "step" : undefined}
                >
                  {item}
                </li>
              ))}
            </ol>
          )}
          <Link className="underline underline-offset-4" href="/assessment/chat">
            Open chat view
          </Link>
        </aside>
        <div className="min-w-0 space-y-4">
          <p className={styles.note}>
            Guided preview · Your answers stay in this tab. Leave out names and
            contact details.
          </p>
          {content}
        </div>
      </div>
    );
  return (
    <main className={ui.workspace}>
      <nav aria-label="Assessment chats">
        <Link href="/">CrickDNA</Link>
        <button disabled={busy} onClick={() => switchChat({ answers: [] })}>
          <Plus />
          New chat
        </button>
        {recent.length > 0 && <strong>Recent</strong>}
        {recent.map((item, i) => (
          <button key={i} disabled={busy} onClick={() => switchChat(item)}>
            <MessageSquare size={18} />
            {item.answers[0].slice(0, 45)}
          </button>
        ))}
        <Link href="/assessment">Step view</Link>
        <Link href="/">← Back to home</Link>
      </nav>
      <div className={ui.conversation} aria-busy={busy}>
        <h1>
          Program assessment <span>{hints ? "AI-assisted" : "Guided"}</span>
        </h1>
        <div className={styles.flow + " !block"}>{content}</div>
        <p className="text-center text-sm text-stone-600">
          {hints ? "AI interpreted the opening answer. Guided rules run the follow-ups and program matching." :
            "Guided questions run in this tab. Signed-in players can opt in to AI for their opening answer. Keep personal details out of chat."}
        </p>
      </div>
      <aside className={ui.profile}>
        <details open>
          <summary>Player profile</summary>
          <dl>
            <div>
              <dt>Role</dt>
              <dd>{role || "—"}</dd>
            </div>
            <div>
              <dt>Level</dt>
              <dd>{level || "—"}</dd>
            </div>
          </dl>
          <Image
            src="/nets-1.webp"
            alt="Practice nets"
            width={420}
            height={420}
          />
          <h3>Training focus</h3>
          {program ? (
            <Link className="underline" href={"/training/" + program.slug}>
              {program.name}
            </Link>
          ) : (
            <p>
              {state.paused
                ? "Assessment paused"
                : goal || "Choose a goal to get a suggestion."}
            </p>
          )}
        </details>
      </aside>
    </main>
  );
}
