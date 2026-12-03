import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import styles from "./Editorial.module.css";

export function HeroSection() {
  return (
    <section className={styles.hero}>
      <div className={styles.heroGrid}>
        <div className={styles.lead}>
          <p className={styles.kicker}>Cricket training</p>
          <h1>Back to<br />the <em>nets.</em></h1>
          <p className={styles.deck}>What did your last innings tell you? Find the strength or speed work to take into your next session.</p>
          <div className={styles.actions}>
            <Link className={styles.primary} href="/assessment">Find my training program <ArrowUpRight size={18} /></Link>
            <Link className={styles.secondary} href="/training">Browse programs</Link>
          </div>
        </div>
        <figure className={styles.portrait}>
          <Image src="/batting-practice.webp" alt="A helmeted batter watching the bowler from the crease" fill preload sizes="(max-width: 740px) 90vw, (max-width: 1458px) 46vw, 660px" />
          <figcaption><a href="https://unsplash.com/photos/kD2NachJ-qY">Photo by moonwalkr</a></figcaption>
        </figure>
      </div>
      <nav className={styles.index} aria-label="On this page">
        <a href="#intelligence">The approach</a><a href="#performance">Player scorecards</a>
        <a href="#match">Match reading</a><a href="#training">Training programs</a>
      </nav>
    </section>
  );
}
