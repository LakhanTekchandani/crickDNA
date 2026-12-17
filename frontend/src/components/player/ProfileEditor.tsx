"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useSession } from "../auth/Session";
import { TrainingPage } from "../training/TrainingPage";
import styles from "../training/Training.module.css";
import { DeleteAccount } from "./DeleteAccount";
import { accountRequest, takeDestination } from "@/lib/accountFlow";
import { assessmentPrefill, clearAssessmentDraft } from "@/lib/assessmentDraft";

type Answers = Record<string, string | number | boolean | string[]>;
type Field = {
  key: string; label: string; required?: boolean;
  kind: "select" | "multiple" | "number" | "number-or-unsure" | "note" | "dates" | "permission";
  options?: (string | number)[]; roles?: string[]; when?: { key: string; value: string };
};
type Config = { steps: { title: string; fields: Field[] }[]; privacyUrl: string | null };
type Profile = { draft: { answers: Answers; step: number; revision: number } | null; saved: Answers; completed: boolean; warnings: string[] };
type Problem = Error & { fields?: Record<string, string> };
const control = "w-full rounded-md border border-stone-400 bg-white px-3 py-2 text-stone-900";

function visible(field: Field, answers: Answers) {
  return (!field.roles || field.roles.includes(String(answers.cricketRole))) &&
    (!field.when || answers[field.when.key] === field.when.value);
}

function Input({ field, value, update }: { field: Field; value?: Answers[string]; update: (value: Answers[string] | undefined) => void }) {
  const { kind, key, label, options } = field;
  const text = String(value ?? "");
  if (kind === "permission") {
    return <label className="flex items-start gap-3"><input type="checkbox" checked={value === true} onChange={event => update(event.target.checked)} /> {label}</label>;
  }
  if (kind === "multiple") {
    const selected = Array.isArray(value) ? value : [];
    return <fieldset aria-describedby={key + "-error"}><legend className="font-semibold">{label}{field.required && " (required)"}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {options?.map(option => {
          const item = String(option);
          return <label key={item} className="flex items-center gap-2">
            <input type="checkbox" checked={selected.includes(item)} onChange={event => {
              if (!event.target.checked) update(selected.filter(current => current !== item));
              else if (item === "None/bodyweight") update([item]);
              else update([...selected.filter(current => current !== "None/bodyweight"), item]);
            }} />{item}
          </label>;
        })}
      </div>
    </fieldset>;
  }
  if (kind === "dates") {
    const dates = Array.isArray(value) ? value : [];
    return <fieldset className="grid gap-2" aria-describedby={key + "-error"}><legend className="font-semibold">{label}</legend>
      <label className="flex items-center gap-2"><input type="checkbox" checked={value === "Not sure"} onChange={event => update(event.target.checked ? "Not sure" : undefined)} /> Not sure</label>
      {value !== "Not sure" && <>
        {dates.map(item => <span key={item}>{item} <button type="button" className={styles.link} aria-label={"Remove match " + item} onClick={() => update(dates.filter(candidate => candidate !== item))}>Remove</button></span>)}
        <input className={control} aria-label="Add a match date" type="date" value="" onChange={event => {
          if (event.target.value && !dates.includes(event.target.value)) update([...dates, event.target.value]);
        }} />
      </>}
    </fieldset>;
  }
  const labelled = { id: key, "aria-describedby": key + "-error", className: control };
  return <div className="grid gap-2">
    <label className="font-semibold" htmlFor={key}>{label}{field.required && " (required)"}</label>
    {kind === "select" ? <select {...labelled} value={text} onChange={event => {
      const next = options?.find(option => String(option) === event.target.value);
      update(next);
    }}><option value="">Select…</option>{options?.map(option => <option key={option} value={option}>{option}</option>)}</select> :
      kind === "note" ? <textarea {...labelled} rows={3} maxLength={500} value={text} onChange={event => update(event.target.value || undefined)} /> :
      <input {...labelled} type="number" inputMode={key === "age" || key === "trainingDaysPerWeek" ? "numeric" : "decimal"}
        step={key === "age" || key === "trainingDaysPerWeek" ? 1 : "any"} disabled={value === "Not sure"}
        value={value === "Not sure" ? "" : text} onChange={event => update(event.target.value ? event.target.valueAsNumber : undefined)} />}
    {kind === "number-or-unsure" && <label className="flex items-center gap-2"><input type="checkbox" checked={value === "Not sure"} onChange={event => update(event.target.checked ? "Not sure" : undefined)} /> Not sure</label>}
  </div>;
}

function Editor({ editing }: { editing: boolean }) {
  const router = useRouter();
  const [config, setConfig] = useState<Config>();
  const [answers, setAnswers] = useState<Answers>({});
  const [imported, setImported] = useState<ReturnType<typeof assessmentPrefill>>(null);
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [warning, setWarning] = useState<string[]>([]);
  const [confirmMeasurements, setConfirmMeasurements] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [draftStatus, setDraftStatus] = useState("");
  const [completed, setCompleted] = useState(false);
  const [useAssessment, setUseAssessment] = useState(false);
  const operation = useRef<Promise<unknown>>(Promise.resolve());
  const userChanged = useRef(false);
  const pending = useRef(false);
  const revision = useRef(0);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let alive = true;
    Promise.all([
      accountRequest<Config>("profile/options"), accountRequest<Profile>("profile/draft"),
    ]).then(([next, saved]) => {
      if (!alive) return;
      setConfig(next);
      setAnswers(saved.draft?.answers ?? saved.saved);
      setStep(Math.min(saved.draft?.step ?? 0, next.steps.length));
      setCompleted(saved.completed);
      revision.current = saved.draft?.revision ?? 0;
      setWarning(saved.warnings);
      if (!saved.completed && !saved.draft) setImported(assessmentPrefill());
    }).catch(problem => { if (alive) setError(problem.message); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!config || !userChanged.current || typeof answers.age !== "number" || answers.age < 18 || busy) return;
    const timer = window.setTimeout(() => {
      const save = operation.current.catch(() => {}).then(async () => {
        const next = await accountRequest<{ revision: number }>("profile/draft", "PATCH", { answers, step, revision: revision.current });
        revision.current = next.revision;
      });
      operation.current = save;
      save.then(() => setDraftStatus("Draft saved"), () => setDraftStatus("Draft pending. Check your answers or connection."));
    }, 650);
    return () => window.clearTimeout(timer);
  }, [answers, step, config, busy]);

  function update(key: string, value?: Answers[string]) {
    userChanged.current = true;
    setDraftStatus("");
    setConfirmMeasurements(false);
    setConfirmed(false);
    setErrors(existing => ({ ...existing, [key]: "" }));
    setAnswers(existing => {
      const next = { ...existing };
      if (value === undefined) delete next[key];
      else next[key] = value;
      for (const field of config?.steps.flatMap(section => section.fields) ?? []) {
        if (!visible(field, next)) delete next[field.key];
      }
      if (key === "primaryGoal" && Array.isArray(next.secondaryGoals)) next.secondaryGoals = next.secondaryGoals.filter(goal => goal !== value);
      return next;
    });
  }

  function focusStep(next: number) {
    setStep(next);
    requestAnimationFrame(() => heading.current?.focus());
  }

  async function advance(event: React.FormEvent) {
    event.preventDefault();
    if (!config || pending.current) return;
    pending.current = true;
    setBusy(true);
    setErrors({});
    setError("");
    try {
      await operation.current.catch(() => {});
      if (step < config.steps.length) {
        const result = await accountRequest<{ warnings: string[]; revision: number }>("profile/draft", "PATCH", { answers, step: step + 1, checks: step + 1, revision: revision.current });
        revision.current = result.revision;
        setWarning(result.warnings);
        focusStep(step + 1);
      } else {
        await accountRequest("profile/complete", "POST", { answers, confirmed, confirmMeasurements, revision: revision.current });
        userChanged.current = false;
        const recommended = useAssessment ? imported?.recommendedProgram : undefined;
        clearAssessmentDraft();
        const destination = takeDestination();
        const next = editing ? "/dashboard" : recommended && ["/assessment", "/dashboard"].includes(destination) ? `/training/${recommended}` : destination;
        router.replace(next === "/assessment" ? "/dashboard" : next);
      }
    } catch (reason) {
      const problem = reason as Problem;
      if (problem.fields) {
        setErrors(problem.fields);
        const first = config.steps.findIndex(section => section.fields.some(field => problem.fields?.[field.key]));
        if (first !== -1) focusStep(first);
      }
      setError(problem.fields ? "Check the highlighted fields." : problem.message);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  async function withdraw() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      await operation.current.catch(() => {});
      await accountRequest("profile/withdraw-health-consent", "POST", {});
      userChanged.current = false;
      revision.current = 0;
      const nonHealth = { ...answers };
      for (const field of config?.steps[2].fields ?? []) delete nonHealth[field.key];
      setAnswers({ ...nonHealth, healthConsent: false });
      setDraftStatus("Health permission withdrawn.");
    } catch (reason) {
      setError((reason as Error).message);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  if (!config) return <p role={error ? "alert" : "status"}>{error || "Loading your profile…"}</p>;
  const review = step === config.steps.length;
  return <div className="grid gap-5">
    {imported && <aside className="rounded border border-stone-300 p-4">
      <h3>Assessment answers available</h3>
      <p>{Object.values(imported.values).join(" · ")}</p>
      <button disabled={busy} type="button" className={styles.link} onClick={() => {
        userChanged.current = true;
        setAnswers(current => ({ ...imported.values, ...current }));
        setUseAssessment(true);
        setDraftStatus("Check the imported values in your profile before saving.");
      }}>Use these answers</button>
    </aside>}
    <nav aria-label="Onboarding steps"><ol className="flex flex-wrap gap-3">
      {[...config.steps.map(section => section.title), "Review"].map((title, index) => <li key={title} aria-current={index === step ? "step" : undefined}>{index + 1}. {title}</li>)}
    </ol></nav>
    <form className="grid gap-5" onSubmit={advance} noValidate>
      <h2 tabIndex={-1} ref={heading}>{review ? "Review your profile" : config.steps[step].title}</h2>
      {step === 2 && <p>Screening answers help the Trainer decide whether a workout can be generated. You can decline permission and still browse. {config.privacyUrl && <a className={styles.link} href={config.privacyUrl}>Privacy Notice</a>}</p>}
      {review ? <>
        {config.steps.map((section, index) => <section key={section.title}>
          <h3>{section.title} <button type="button" disabled={busy} className={styles.link} onClick={() => focusStep(index)}>Edit</button></h3>
          <dl>{section.fields.filter(field => visible(field, answers)).map(field =>
            <div className="flex flex-wrap gap-2 border-b border-stone-200 py-1" key={field.key}><dt>{field.label}</dt><dd className="font-semibold">{answers[field.key] === undefined ? "Skipped" : String(answers[field.key])}</dd></div>)}</dl>
        </section>)}
        {warning.length > 0 && <label className="flex items-start gap-2"><input type="checkbox" checked={confirmMeasurements} onChange={event => setConfirmMeasurements(event.target.checked)} /> I checked the flagged height or weight and confirm the values.</label>}
        <label className="flex items-start gap-2"><input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)} /> I reviewed my answers and want to save this profile.</label>
      </> : config.steps[step].fields.filter(field => visible(field, answers)).map(field => <div key={field.key}>
        <Input field={field} value={answers[field.key]} update={value => update(field.key, value)} />
        <p id={field.key + "-error"} className="text-red-800">{errors[field.key]}</p>
      </div>)}
      {error && <p role="alert" className="text-red-800">{error}</p>}
      {draftStatus && <p role="status">{draftStatus}</p>}
      <div className="flex flex-wrap gap-4">
        {step > 0 && <button type="button" disabled={busy} className={styles.link} onClick={() => focusStep(step - 1)}>Back</button>}
        <button disabled={busy || (review && !confirmed)} className={styles.primary}>{busy ? "Saving…" : review ? "Save profile" : "Next"}</button>
      </div>
    </form>
    {completed && <button type="button" disabled={busy} className={styles.link + " justify-self-start"} onClick={withdraw}>Withdraw health-data permission</button>}
    {editing && <DeleteAccount />}
  </div>;
}

export function ProfileEditor({ editing = false }: { editing?: boolean }) {
  const { user, loading } = useSession();
  return <TrainingPage title={editing ? "Edit player profile" : "Complete your player profile"} section="Dashboard">
    <section className={styles.sheet}>
      {loading ? <p role="status">Checking your session…</p> : !user || user.verificationRequired ?
        <Link className={styles.primary} href={user ? "/verify-email" : "/login"}>{user ? "Verify your email" : "Log in to continue"}</Link> :
        <Editor editing={editing} key={user.id} />}
    </section>
  </TrainingPage>;
}
