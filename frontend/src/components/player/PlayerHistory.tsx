"use client";

import Link from "next/link";
import { useSession } from "../auth/Session";
import { useTrainingData } from "../training/useTrainingData";
import { getProgramPreview } from "@/lib/training";
import styles from "../training/Training.module.css";

function History() {
  const result = useTrainingData<{ workouts: { _id: string; programSlug: string; active?: boolean; startedAt?: string; stoppedAt?: string; stopRequestedAt?: string; completedAt?: string; completedExerciseIds: string[] }[] }>("/api/player-training/workouts");
  if (result.error) return <p role="alert">Could not load training history. <button className={styles.link} onClick={result.retry}>Retry</button></p>;
  if (!result.data) return <p role="status">Loading training history…</p>;
  const workouts = result.data.workouts.filter(workout => workout.active || workout.completedAt || workout.stoppedAt);
  if (!workouts.length) return <p>No workouts recorded yet.</p>;
  return <ul className="grid gap-3">{workouts.map(workout => {
    const program = getProgramPreview(workout.programSlug);
    const finished = workout.completedAt ?? workout.stoppedAt;
    return <li key={workout._id}>
      {program?.name ?? "Cricket training"} · Completed steps: {workout.completedExerciseIds.length}
      {finished && <> · {workout.stoppedAt ? "Stopped" : "Finished"} <time dateTime={finished}>{new Date(finished).toLocaleDateString()}</time></>}
      {workout.active && program && <Link className={styles.link + " block"} href={`/training/${program.slug}/session`}>
        {workout.stopRequestedAt ? "Finish workout feedback" : workout.startedAt ? "Resume workout" : "Open workout"}
      </Link>}
    </li>;
  })}</ul>;
}

export function PlayerHistory() {
  const { user, loading } = useSession();
  return <section className={styles.sheet + " mb-10"} aria-labelledby="actual-history">
    <h2 id="actual-history">Your training history</h2>
    {loading ? <p role="status">Checking your session…</p> :
      user && !user.verificationRequired ? <History key={user.id} /> : <Link href={user ? "/verify-email" : "/login"}>{user ? "Verify your email" : "Log in to see your history"}</Link>}
  </section>;
}
