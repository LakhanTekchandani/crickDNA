import { ArrowUpRight, Dumbbell, Timer } from "lucide-react";
import styles from "./Training.module.css";
import Link from "next/link";
import { programs } from "@/lib/training";

export function Programs() {
  return (
    <div className={styles.catalog}>
      <div className={styles.cards}>
        {programs.map(program => (
          <Link data-scroll="card" key={program.slug} className={styles.card} href={`/training/${program.slug}`} aria-label={`Explore ${program.name}`}>
            {program.slug === "batsman-strength" ? <Dumbbell aria-hidden /> : <Timer aria-hidden />}
            <h3>{program.name}</h3>
            <p>{program.description}</p>
            <span>Explore program <ArrowUpRight size={18} aria-hidden /></span>
          </Link>
        ))}
      </div>
      <div data-scroll="panel" className={styles.callout}>
        <div>
          <h3>Which program fits your game?</h3>
          <p>Take the free 3-minute assessment. This preview uses preset rules.</p>
        </div>
        <Link className={styles.primary} href="/assessment">Find my program <ArrowUpRight size={18} aria-hidden /></Link>
      </div>
    </div>
  );
}
