import styles from "./Training.module.css";
import Link from "next/link";
import { programs } from "@/lib/training";

export function Programs() {
  return (
    <div className={styles.catalog}>
      <div className={styles.cards}>
        {programs.map(program => (
          <article key={program.slug} className={styles.card}>
            <h3>{program.name}</h3>
            <p>{program.description}</p>
            <Link className={styles.link} href={`/training/${program.slug}`} aria-label={`Explore ${program.name}`}>Explore program</Link>
          </article>
        ))}
      </div>
      <div className={styles.callout}>
        <h3>Not sure which program is right for you?</h3>
        <p>Free AI Assessment · about 3 minutes. Try the guided preview before live AI is connected.</p>
        <Link className={styles.primary} href="/assessment">Find My Training Program</Link>
      </div>
    </div>
  );
}
