"use client";

import { useTrainingData } from "./useTrainingData";
import styles from "./Training.module.css";

type Program = { goal: string; description: string; focus: string; outcomes: string; exerciseCount: number };

export function ProgramDetails({ slug }: { slug: string }) {
  const details = useTrainingData<{ program: Program }>(`/api/programs/${slug}`);
  if (details.error) return <p role="alert">Could not load this program. <button className={styles.link} onClick={details.retry}>Retry</button></p>;
  if (!details.data) return <p role="status">Loading program details…</p>;

  const { program } = details.data;
  return (
    <>
      <h2 id="overview">{program.goal}</h2>
      <p>{program.description}</p>
      <h3 id="focus">Training focus</h3>
      <p>{program.focus}</p>
      <h3>What you’ll work on</h3>
      <p>{program.outcomes}</p>
      <p>{program.exerciseCount} exercises in the program.</p>
    </>
  );
}
