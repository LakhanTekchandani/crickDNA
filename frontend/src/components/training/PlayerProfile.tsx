"use client";

import Link from "next/link";
import { useSession } from "../auth/Session";
import { useTrainingData } from "./useTrainingData";
import styles from "./Training.module.css";

function ProfileSummary() {
  const result = useTrainingData<{ completed: boolean; saved: { cricketRole?: string; playingLevel?: string; battingPosition?: string } }>("/api/profile/draft");
  if (result.error) return <p role="alert">Could not load your profile. <button className={styles.link} onClick={result.retry}>Retry</button></p>;
  if (!result.data) return <p role="status">Loading your profile…</p>;
  const { completed, saved } = result.data;
  return <div className="grid gap-3 justify-items-start">
    {completed && <p>{[saved.cricketRole, saved.playingLevel, saved.battingPosition].filter(Boolean).join(" · ")}</p>}
    <Link className={styles.primary} href={completed ? "/profile/edit" : "/onboarding"}>{completed ? "Edit profile" : "Complete onboarding"}</Link>
  </div>;
}

export function PlayerProfile() {
  const { user, loading } = useSession();
  return <section className={styles.sheet + " mb-10"} aria-labelledby="player-profile">
    <h2 id="player-profile" className="mb-4">Your player profile</h2>
    {loading ? <p role="status">Checking your session…</p> : user && !user.verificationRequired ?
      <ProfileSummary key={user.id} /> : <Link className={styles.link} href={user ? "/verify-email" : "/login"}>{user ? "Verify your email" : "Log in to create or edit your profile"}</Link>}
  </section>;
}
