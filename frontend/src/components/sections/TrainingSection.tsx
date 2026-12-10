import Link from "next/link";
import { ProgramCards } from "@/components/training/Programs";

import styles from "./Editorial.module.css";
export function TrainingSection() {
  return (
    <section id="training" className={styles.programs}>
      <h2 data-reveal="rise">Training programs</h2>
      <ProgramCards />
      <div className="flex flex-wrap gap-5 items-center justify-between">
        <p className="text-xl">
          Which program fits your game? Try the 3-minute assessment.
        </p>
        <Link className={styles.action} href="/assessment">
          Find my program ↗
        </Link>
      </div>
    </section>
  );
}
