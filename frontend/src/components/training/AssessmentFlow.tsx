"use client";

import ui from "./Coach.module.css";
import Image from "next/image";
import { ArrowRight, MessageSquare, Plus } from "lucide-react";
import { Counter } from "./Counter";
import { useSession } from "@/components/auth/Session";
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
    if (
      Array.isArray(data) &&
      data.length <= 8 &&
      data.every((a) => typeof a === "string" && a.length <= 600)
    )
      return data as Answers;
  } catch {
    /* The current page still works with browser storage disabled. */
  }
  return memory;
}

export function AssessmentFlow({ chat = false }: { chat?: boolean }) {
  const { user } = useSession();
  const [answers, setAnswers] = useState<Answers | null>(null);
  const [recent, setRecent] = useState<Answers[]>([]);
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
    } catch {
      /* Use the in-memory copy for client navigation. */
    }
    setAnswers(next);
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
  }
  if (!answers) return <p role="status">Loading your assessment…</p>;
  const state = evaluate(answers);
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
    <button type="button" className={styles.link} onClick={() => save([])}>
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
  function answer(value: string) {
    if (state.choices.includes(value) && value === "Let me start again")
      save([]);
    else if (value.trim() && answers) save([...answers, value.trim()]);
  }
  function switchChat(next: Answers) {
    if (!answers) return;
    setRecent((previous) =>
      [answers, ...previous]
        .filter((item) => item.length && item !== next)
        .slice(0, 4),
    );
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
                <Link className={styles.primary} href="/signup?from=assessment">
                  Create free account
                </Link>
              )}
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
                      <button key={prompt} onClick={() => answer(prompt)}>
                        {prompt}
                      </button>
                    ),
                  )}
                </div>
              </div>
            ) : (
              <h2 id="assessment-question">{state.question}</h2>
            )}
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
                    answer(message);
                  }}
                >
                  <input
                    aria-label="Tell me about your game"
                    placeholder="Tell me about your game…"
                    maxLength={600}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                  />
                  <button aria-label="Send" disabled={!message.trim()}>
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
          </>
        )}
        {answers.length > 0 && !state.paused && !state.confirmed && (
          <button
            type="button"
            className={styles.link}
            onClick={() => {
              save(answers.slice(0, -1));
              if (answers.length === 1) setMessage(answers[0]);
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
        <button onClick={() => switchChat([])}>
          <Plus />
          New chat
        </button>
        {recent.length > 0 && <strong>Recent</strong>}
        {recent.map((item, i) => (
          <button key={i} onClick={() => switchChat(item)}>
            <MessageSquare size={18} />
            {item[0].slice(0, 45)}
          </button>
        ))}
        <Link href="/assessment">Step view</Link>
        <Link href="/">← Back to home</Link>
      </nav>
      <div className={ui.conversation}>
        <h1>
          Program assessment <span>Preview</span>
        </h1>
        <div className={styles.flow + " !block"}>{content}</div>
        <p className="text-center text-sm text-stone-600">
          Preview uses preset rules. Keep personal details out of chat. Recent
          chats clear on reload.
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
