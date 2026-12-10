import Image from "next/image";
import Link from "next/link";
import { TrainingPage } from "@/components/training/TrainingPage";
import styles from "@/components/training/Training.module.css";

export const metadata = {
  title: "About CrickDNA | Cricket training and player development",
};

export default function AboutPage() {
  return (
    <TrainingPage title="About CrickDNA" section="About">
      <div className="photo-wall" aria-hidden="true">
        {[
          ["player-0", "rajgir-stadium"],
          ["player-3", "player-1"],
          ["batting-practice", "player-2"],
        ].map((pair) => (
          <div key={pair[0]}>
            {pair.map((name) => (
              <Image
                key={name}
                width={500}
                height={500}
                src={`/${name}.webp`}
                alt=""
                sizes="33vw"
              />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-12 max-w-4xl">
        <article className={styles.sheet}>
          <h2>What should you work on at your next net session?</h2>
          <p className="mt-5">
            CrickDNA helps players answer that question. One batter wants more
            power through a drive. Another wants a quicker turn for the second
            run. Their training starts with different priorities.
          </p>
          <h3>How we choose a program</h3>
          <p>
            The guided assessment asks about your role, experience, goals and
            current limitations. It explains which answers led to a program
            suggestion. The current catalog covers batting strength and speed
            between wickets.
          </p>
          <h3>Our vision</h3>
          <p>
            Give every player a clear focus for practice, from their first club
            match to their next competitive season.
          </p>
          <div className={styles.actions + " mt-6"}>
            <Link href="/assessment" className={styles.primary}>
              Find my training program
            </Link>
            <Link href="/training" className={styles.link}>
              Explore programs
            </Link>
          </div>
        </article>
      </div>
    </TrainingPage>
  );
}
