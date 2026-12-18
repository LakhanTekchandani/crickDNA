"use client";

import { useRef, useState, type FormEvent } from "react";
import { accountRequest } from "@/lib/accountFlow";
import { useSession } from "../auth/Session";
import Link from "next/link";
import styles from "../training/Training.module.css";
import { useTrainingData } from "../training/useTrainingData";

type Options = { fields: Record<string, string[]>; equipment: string[] };
type Step = { exerciseId: string; technique: string; sets: number; reps: number; restSeconds: number; durationMinutes: number; intensity: string };
type Workout = { _id: string; plan: { steps: Step[] }; completedExerciseIds: string[]; startedAt?: string; stopRequestedAt?: string; completedAt?: string; stoppedAt?: string };
type Progress = { workout: Workout | null; canContinue: boolean };

const labels: Record<string, string> = {
  currentPain: "Current pain",
  currentInjury: "New injury or change since screening",
  fatigue: "Fatigue today",
  recovery: "Recovery today",
  recentLoad: "Recent training or match load",
};

export function WorkoutFlow({ program }: { program: { slug: string; name: string } }) {
  const { user, loading } = useSession();
  if (loading) return <p role="status">Checking your session…</p>;
  if (!user) return <Link className={styles.link} href="/login">Log in to open your workout</Link>;
  if (!user.verified) return <Link className={styles.link} href="/verify-email">Verify your email to enroll</Link>;
  return <SessionWorkout key={user.id + program.slug} program={program} />;
}

function SessionWorkout({ program }: { program: { slug: string; name: string } }) {
  const active = useTrainingData<Progress>("/api/player-training/workouts/active?program=" + encodeURIComponent(program.slug));
  const [options, setOptions] = useState<Options>();
  const [progress, setProgress] = useState<Progress>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [recheck, setRecheck] = useState(false);
  const pending = useRef(false);
  const current = progress ?? active.data;
  const workout = current?.workout;
  const step = workout?.completedExerciseIds.length ?? 0;
  const stopped = Boolean(workout?.stopRequestedAt);
  async function run(action: () => Promise<void>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try { await action(); } catch (problem) { setError((problem as Error).message); }
    finally { pending.current = false; setBusy(false); }
  }
  function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    void run(async () => {
      const { readinessId } = await accountRequest<{ readinessId: string }>("player-training/readiness", "POST", {
        ...Object.fromEntries(data), sessionMinutes: Number(data.get("sessionMinutes")), equipmentAccess: data.getAll("equipmentAccess"),
      });
      setProgress(await accountRequest<Progress>("player-training/workouts", "POST", { readinessId, programSlug: program.slug }));
    });
  }
  function checkpoint(data: { completedSteps: number } | { stop: true }) {
    if (!workout) return;
    void run(async () => {
      try {
        setProgress(await accountRequest<Progress>(`player-training/workouts/${workout._id}/progress`, "PATCH", data));
      } catch (problem) {
        if ((problem as { status?: number }).status === 409) setRecheck(true);
        throw problem;
      }
    });
  }
  function complete(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!workout) return;
    const data = {
      ...Object.fromEntries(new FormData(event.currentTarget)),
      stopped, completedExerciseIds: workout.completedExerciseIds,
    };
    void run(async () => {
      const result = await accountRequest<{ workout: Workout }>(`player-training/workouts/${workout._id}/complete`, "POST", data);
      setProgress({ workout: result.workout, canContinue: false });
    });
  }
  return <section className="mt-5 grid gap-4 border-t border-stone-300 pt-5">
    <h3>{program.name} workout</h3>
    {(options || current?.canContinue) && !workout?.completedAt && !workout?.stoppedAt && <p>If you experience chest pain, fainting or severe breathing difficulty during activity, stop and seek urgent medical help.</p>}
    {!current ? active.error ? <p role="alert">Could not check for an active workout. <button onClick={active.retry} className={styles.link}>Retry</button></p> :
      <p role="status">Looking for an active workout…</p> : !workout && !options ? (
      <button disabled={busy} className={styles.primary + " justify-self-start"} onClick={() => run(async () => {
        await accountRequest("player-training/enrollments", "POST", { programSlug: program.slug });
        setOptions(await accountRequest<Options>("player-training/readiness/options"));
      })}>Confirm enrollment and check readiness</button>
    ) : !workout && options ? (
      <form onSubmit={generate} className="grid gap-4">
        {Object.entries(options.fields).map(([key, values]) => <label className="grid gap-2" key={key}>{labels[key]}
          <select name={key} required defaultValue="" className="rounded border p-2"><option value="">Select…</option>{values.map(value => <option key={value}>{value}</option>)}</select>
        </label>)}
        <label className="grid gap-2">Available minutes today<input className="rounded border p-2" name="sessionMinutes" type="number" inputMode="numeric" min={1} max={90} required /></label>
        <fieldset className="grid gap-2"><legend>Available equipment today</legend>{options.equipment.map(item =>
          <label className="flex items-center gap-2" key={item}><input type="checkbox" name="equipmentAccess" value={item} />{item}</label>)}</fieldset>
        <button className={styles.primary + " justify-self-start"} disabled={busy}>Check readiness and generate workout</button>
      </form>
    ) : workout && (workout.completedAt || workout.stoppedAt) ? <p role="status">{workout.stoppedAt ? "Stopped workout feedback saved." : "Workout feedback saved."} See your training history on the <Link className={styles.link} href="/dashboard">dashboard</Link>.</p> :
      workout && !stopped && (!current.canContinue || recheck) && step < workout.plan.steps.length ? (
        <div className="grid gap-3">
          <p>Recheck the workout status, or end this session and record feedback before starting a new one.</p>
          <div className="flex flex-wrap gap-4">
            <button disabled={busy} className={styles.link} onClick={() => { setProgress(undefined); setRecheck(false); setError(""); active.retry(); }}>Reload workout status</button>
            <button disabled={busy} className={styles.primary} onClick={() => checkpoint({ stop: true })}>End session</button>
          </div>
        </div>
      ) : workout && !workout.startedAt && !stopped ? (
        <div className="grid gap-3">
          <p>Your plan has {workout.plan.steps.length} steps. Each completed step is saved.</p>
          <button disabled={busy} className={styles.primary + " justify-self-start"} onClick={() => checkpoint({ completedSteps: 0 })}>Start workout</button>
        </div>
      ) : workout && step < workout.plan.steps.length && !stopped ? (
        <div className="grid gap-3">
          <p>Step {step + 1} of {workout.plan.steps.length}</p>
          <p>{workout.plan.steps[step].technique}</p>
          <p>{workout.plan.steps[step].sets} sets · {workout.plan.steps[step].reps} reps · {workout.plan.steps[step].restSeconds}s rest · {workout.plan.steps[step].durationMinutes} min · {workout.plan.steps[step].intensity}</p>
          <div className="flex flex-wrap gap-4">
            <button disabled={busy} className={styles.primary} onClick={() => checkpoint({ completedSteps: step + 1 })}>Complete step</button>
            <button disabled={busy} className={styles.link} onClick={() => checkpoint({ stop: true })}>Stop workout</button>
            <Link className={styles.link} href="/dashboard">Pause and return to dashboard</Link>
          </div>
        </div>
      ) : workout ? (
        <form onSubmit={complete} className="grid gap-3">
          {stopped && <p role="status">Workout stopped. Leave feedback before returning to training.</p>}
          {Object.entries({ difficulty: ["Easy", "About right", "Hard"], fatigue: ["Low", "Moderate", "High", "Not sure"], discomfort: ["No", "Yes", "Unsure"] }).map(([key, values]) =>
            <label className="grid gap-2 capitalize" key={key}>{key}
              <select name={key} required defaultValue="" className="rounded border p-2"><option value="">Select…</option>{values.map(value => <option key={value}>{value}</option>)}</select>
            </label>)}
          <label className="grid gap-2">Notes (optional)<textarea className="rounded border p-2" maxLength={500} name="notes" /></label>
          <button className={styles.primary + " justify-self-start"} disabled={busy}>Save feedback</button>
        </form>
      ) : null}
    {busy && <p role="status">Please wait…</p>}
    {error && <p role="alert">{error} <Link className={styles.link} href="/profile/edit">Review player profile</Link></p>}
  </section>;
}
