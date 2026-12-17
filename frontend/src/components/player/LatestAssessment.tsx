"use client";

import Link from "next/link";
import { useSession } from "../auth/Session";
import { useTrainingData } from "../training/useTrainingData";
import { getProgramPreview } from "@/lib/training";
import styles from "../training/Training.module.css";

function SavedAssessment() {
  const { data, error, retry } = useTrainingData<{ assessment: { programSlug?: string; role: string; goal: string; createdAt: string } }>("/api/assessments/latest", true);
  if (error) return <p role="alert">Could not load your saved result. <button className={styles.link} onClick={retry}>Retry</button></p>;
  if (data === undefined) return <p role="status">Loading your latest assessment…</p>;
  if (data === null) return <Link href="/assessment/chat" className={styles.link}>Take an assessment</Link>;
  const { assessment } = data;
  const program = getProgramPreview(assessment.programSlug);
  return <div className="space-y-2">
    <p>{program?.name || "No matching program"} · {assessment.role} · {assessment.goal}</p>
    <time dateTime={assessment.createdAt}>{new Date(assessment.createdAt).toLocaleDateString()}</time>
    {program && <Link href={`/training/${program.slug}`} className={styles.link + " block"}>View program</Link>}
  </div>;
}

export function LatestAssessment() {
  const { user } = useSession();
  if (!user || user.verificationRequired) return null;
  return <section className={styles.sheet + " mb-10"} aria-labelledby="latest-assessment">
    <h2 id="latest-assessment">Latest saved assessment</h2>
    <SavedAssessment key={user.id} />
  </section>;
}
