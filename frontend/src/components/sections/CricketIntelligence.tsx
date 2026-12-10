import Image from "next/image";
import styles from "./Editorial.module.css";
export function CricketIntelligence() {
  return (
    <section id="intelligence" className={styles.split}>
      <div className={styles.story}>
        <h2>What makes up your cricket DNA?</h2>
        <p>
          Two batters can finish on the same score. One struggled to clear the
          infield. The other missed a second run. What would you work on next?
        </p>
      </div>
      <figure className={styles.pixels}>
        <Image
          src="/batting-practice.webp"
          fill
          sizes="(max-width:760px) 90vw,45vw"
          className="object-cover object-bottom"
          alt="Batter taking guard at practice"
        />
        {Array.from({ length: 48 }, (_, i) => (
          <i
            aria-hidden
            key={i}
            style={{ animationRangeStart: "entry " + ((i * 17) % 48) + "%" }}
          />
        ))}
      </figure>
    </section>
  );
}
