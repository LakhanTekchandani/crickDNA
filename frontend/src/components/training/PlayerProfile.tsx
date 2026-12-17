"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useSession } from "@/components/auth/Session";
import { useTrainingData } from "./useTrainingData";
import { confirmedAssessment } from "@/lib/assessmentDraft";
import styles from "./Training.module.css";

const fields = [
  { name: "role", label: "Cricket role", options: ["Batter", "Bowler", "Wicketkeeper", "All-rounder"], required: true },
  { name: "level", label: "Playing level", options: ["Beginner", "Club", "District", "State or higher"], required: true },
  { name: "battingOrder", label: "Batting order", options: ["Top Order", "Middle Order", "Lower Order"], required: false },
] as const;
type Profile = { role: string; level: string; battingOrder?: string };

function ProfileForm({ profile }: { profile?: Profile }) {
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const data = new FormData(event.currentTarget);
    setSaving(true);
    setMessage("");
    setFailed(false);
    try {
      const response = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({
          role: data.get("role"),
          level: data.get("level"),
          battingOrder: data.get("battingOrder") || undefined,
        }),
      });
      if (!response.ok) throw new Error(response.status === 401 ? "Log in again to save your profile." : "Could not save your profile. Please retry.");
      setMessage("Profile saved.");
    } catch (error) {
      setFailed(true);
      setMessage(error instanceof Error && error.name === "Error" ? error.message : "Could not save your profile. Please retry.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save}>
      <fieldset disabled={saving} className="grid gap-4 sm:grid-cols-3">
        {fields.map(field => (
          <label key={field.name} className="grid gap-2 font-semibold">
            {field.label}
            <select name={field.name} required={field.required} defaultValue={profile?.[field.name] ?? ""} className="min-h-11 rounded border border-stone-400 bg-white p-2 text-stone-900">
              <option value="">{field.required ? "Choose an option" : "Unspecified"}</option>
              {field.options.map(option => <option key={option}>{option}</option>)}
            </select>
          </label>
        ))}
      </fieldset>
      <button className={styles.primary + " mt-5"} disabled={saving}>{saving ? "Saving…" : "Save profile"}</button>
      {message && <p className="mt-3" role={failed ? "alert" : "status"}>{message}</p>}
    </form>
  );
}

function SignedInProfile() {
  const profile = useTrainingData<{ profile: Profile }>("/api/profile", true);
  if (profile.error) return <p role="alert">Could not load your profile. <button className={styles.link} onClick={profile.retry}>Retry</button></p>;
  if (profile.data === undefined) return <p role="status">Loading your profile…</p>;
  const assessment = profile.data === null ? confirmedAssessment() : null;
  return <>
    {assessment && <p className="mb-4">Review the role and level imported from your assessment before saving.</p>}
    <ProfileForm profile={profile.data?.profile ?? (assessment ? { role: assessment.role, level: assessment.level } : undefined)} />
  </>;
}

export function PlayerProfile() {
  const { user, loading } = useSession();
  return (
    <section className={styles.sheet + " mb-10"} aria-labelledby="player-profile">
      <h2 className="mb-4" id="player-profile">Your player profile</h2>
      {loading ? <p role="status">Checking your session…</p> :
        user ? <SignedInProfile key={user.id} /> :
        <Link href="/login" className={styles.link}>Log in to create or edit your profile</Link>}
    </section>
  );
}
