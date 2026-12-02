import Image from "next/image";
import Link from "next/link";
import { TrainingPage } from "@/components/training/TrainingPage";
import styles from "@/components/training/Training.module.css";

export const metadata = { title: "About CrickDNA | Cricket training and player development" };

export default function AboutPage() {
  return (
    <TrainingPage title="About CrickDNA" section="About">
      <div className="grid overflow-hidden bg-[#f2f0e5] md:grid-cols-[3fr_2fr]">
        <article className={styles.sheet}>
          <h2>What should you work on at your next net session?</h2>
          <p className="mt-5">CrickDNA helps players answer that question. One batter wants more power through a drive. Another wants a quicker turn for the second run. Their training starts with different priorities.</p>
          <h3>How we choose a program</h3>
          <p>The guided assessment asks about your role, experience, goals and current limitations. It explains which answers led to a program suggestion. The current catalog covers batting strength and speed between wickets.</p>
          <div className={styles.actions + " mt-6"}>
            <Link href="/assessment" className={styles.primary}>Find my training program</Link>
            <Link href="/training" className={styles.link}>Explore programs</Link>
          </div>
        </article>
        <figure className="relative min-h-56 md:min-h-full">
          <Image src="/batting-practice.webp" alt="A batter at the crease during practice" fill sizes="(max-width: 767px) 90vw, 40vw" className="object-cover object-[50%_48%]" />
          <figcaption className="absolute bottom-3 right-3 bg-[#111d24] px-2 py-1 font-mono text-xs text-white">
            <a href="https://unsplash.com/photos/kD2NachJ-qY">Photography / moonwalkr</a>
          </figcaption>
        </figure>
      </div>
    </TrainingPage>
  );
}
