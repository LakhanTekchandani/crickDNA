import Link from "next/link";
import Image from "next/image";
import { programs } from "@/lib/training";
import styles from "./Editorial.module.css";
export function TrainingSection() {
  return (
    <section id="training" className={styles.programs}>
      <h2 data-reveal="rise">Training programs</h2>
      <div className={styles.cards}>
        {programs.map((program) => (
          <Link key={program.slug} href={`/training/${program.slug}`}>
            <Image
              src={
                program.slug === "batsman-strength"
                  ? "/drive.webp"
                  : "/player-3.webp"
              }
              alt=""
              fill
              sizes="(max-width:760px) 90vw,50vw"
            />
            <div>
              <h3>{program.name}</h3>
              <p className="my-4">{program.description}</p>
              <strong>Explore program ↗</strong>
            </div>
          </Link>
        ))}
      </div>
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
