"use client";

import Link from "next/link";
import { useSession } from "../auth/Session";
import { useTrainingData } from "../training/useTrainingData";
import styles from "../training/Training.module.css";

function History() {
  const result = useTrainingData<{ workouts: { _id: string; programSlug: string; completedAt?: string }[] }>("/api/player-training/workouts");
  if (result.error) return <p role="alert">Could not load training history. <button className={styles.link} onClick={result.retry}>Retry</button></p>;
  if (!result.data) return <p role="status">Loading training history…</p>;
  const workouts = result.data.workouts.filter(workout => workout.completedAt);
  if (!workouts.length) return <p>No completed workouts yet.</p>;
  return <ul className="grid gap-2">{workouts.map(workout => <li key={workout._id}>
    {workout.programSlug === "batsman-strength" ? "Batsman Strength Training" : "Batsman Speed & Agility"} · <time dateTime={workout.completedAt}>{new Date(workout.completedAt!).toLocaleDateString()}</time>
  </li>)}</ul>;
}

export function PlayerHistory() {
  const { user, loading } = useSession();
  return <section className={styles.sheet + " mb-10"} aria-labelledby="actual-history">
    <h2 id="actual-history">Your training history</h2>
    {loading ? <p role="status">Checking your session…</p> :
      user && !user.verificationRequired ? <History key={user.id} /> : <Link href={user ? "/verify-email" : "/login"}>{user ? "Verify your email" : "Log in to see your history"}</Link>}
  </section>;
}
