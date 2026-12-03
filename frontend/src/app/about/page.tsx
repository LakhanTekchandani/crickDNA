import Image from "next/image";
import Link from "next/link";
import { TrainingPage } from "@/components/training/TrainingPage";
import styles from "@/components/training/Training.module.css";

export const metadata = { title: "About CrickDNA | Cricket training and player development" };

export default function AboutPage() {
  return (
    <TrainingPage title="About CrickDNA" section="About">
      <div className="grid overflow-hidden rounded-xl bg-white md:grid-cols-[3fr_2fr]">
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
        <figure className="relative aspect-[1.18] md:aspect-auto md:min-h-full">
          <Image src="/batting-practice.webp" alt="A batter at the crease during practice" fill sizes="(max-width: 767px) 90vw, 40vw" className="object-cover object-[50%_97%]" />
        </figure>
      </div>
    </TrainingPage>
  );
}
