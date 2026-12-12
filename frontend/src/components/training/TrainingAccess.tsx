"use client";

import Link from "next/link";
import { useSession } from "@/components/auth/Session";
import { useTrainingData } from "./useTrainingData";
import type { programs } from "@/lib/training";
import styles from "./Training.module.css";

type Program = (typeof programs)[number];

function MemberStatus({ trainer, program }: { trainer: boolean; program?: Program }) {
  const access = useTrainingData<{ active: boolean }>("/api/training-access");

  if (access.error) {
    return <p role="alert">Could not check your training access. <button className={styles.link} onClick={access.retry}>Retry</button></p>;
  }
  if (!access.data) return <p role="status">Checking your subscription…</p>;
  if (!access.data.active) {
    return (
      <>
        <p>A training subscription is required to open the AI Trainer.</p>
        <p className="mt-2">Subscription checkout is coming soon.</p>
        {!trainer && <a href="#available-programs" className={styles.link + " mt-4 inline-block"}>Preview the programs</a>}
      </>
    );
  }
  if (trainer) {
    return <p role="status">Your training access is active. AI Trainer sessions are not available yet.</p>;
  }
  return <Link href={program ? `/coach?program=${program.slug}` : "/coach"} className={styles.primary}>Open AI Trainer</Link>;
}

export function TrainingAccess({ trainer = false, program }: { trainer?: boolean; program?: Program }) {
  const { user, loading } = useSession();
  return (
    <section className={styles.sheet + " mb-8"} id="training-access" aria-labelledby="training-access-heading">
      <h2 id="training-access-heading" className="mb-4">{trainer ? "Member training" : "Train with the AI Trainer"}</h2>
      {program && <p className="mb-4">Selected program: {program.name}</p>}
      {loading ? <p role="status">Checking your session…</p> :
        user ? <MemberStatus key={user.id} trainer={trainer} program={program} /> : (
          <>
            <p className="mb-4">Log in to check your training subscription and access the AI Trainer.</p>
            <Link className={styles.primary} href={`/login?from=training${program ? "&program=" + program.slug : ""}`}>Log in to continue</Link>
          </>
        )}
    </section>
  );
}
