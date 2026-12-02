import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import styles from "./Editorial.module.css";

export function HeroSection() {
  return (
    <section className={styles.hero}>
      <div className={styles.heroGrid}>
        <div className={styles.lead}>
          <p className={styles.kicker}>Cricket performance &amp; training</p>
          <h1>Read your game.<br /><em>Train for it.</em></h1>
          <p className={styles.deck}>A late turn. A mistimed drive. Start with a moment from your innings and find a training program that fits.</p>
          <div className={styles.actions}>
            <Link className={styles.primary} href="/assessment">Find my training program <ArrowUpRight size={19} /></Link>
            <a className={styles.secondary} href="#performance">Explore player profiles <ArrowDown size={16} /></a>
          </div>
        </div>
        <figure className={styles.portrait}>
          <Image src="/batting-practice.webp" alt="A batter in protective gear playing a shot on the pitch" fill preload sizes="(max-width: 740px) 100vw, 48vw" />
          <figcaption><a href="https://unsplash.com/photos/kD2NachJ-qY">Photography / moonwalkr</a></figcaption>
        </figure>
      </div>
      <nav className={styles.index} aria-label="On this page">
        <a href="#intelligence">Cricket intelligence</a>
        <a href="#performance">Player profiles</a>
        <a href="#match">Match reading</a>
        <a href="#training">Training programs</a>
      </nav>
    </section>
  );
}
