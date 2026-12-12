import { ProgramDetails } from "@/components/training/ProgramDetails";
import styles from "@/components/training/Training.module.css";
import Link from "next/link";
import { notFound } from "next/navigation";
import { programs } from "@/lib/training";
import { TrainingPage } from "@/components/training/TrainingPage";

type Props = { params: Promise<{ program: string }> };
export function generateStaticParams() {
  return programs.map(({ slug }) => ({ program: slug }));
}
async function getProgram(params: Props["params"]) {
  const { program } = await params;
  return programs.find((item) => item.slug === program) ?? notFound();
}
export async function generateMetadata({ params }: Props) {
  return { title: (await getProgram(params)).name + " | CrickDNA" };
}
export default async function Page({ params }: Props) {
  const program = await getProgram(params);
  return (
    <TrainingPage title={program.name}>
      <div className={styles.guide}>
        <nav aria-label="Exercise sections">
          <a href="#overview">Overview</a>
          <a href="#focus">Focus</a>
          <a href="#training-access">Training access</a>
        </nav>
        <article className={styles.sheet}>
          <div className={styles.detail}>
            <ProgramDetails slug={program.slug} />
            <div className={styles.actions} id="training-access">
              <Link className={styles.primary} href={`/training?program=${program.slug}#training-access`}>
                Start training
              </Link>
              <Link className={styles.link} href="/assessment">
                Check my program fit
              </Link>
              <Link className={styles.link} href="/training">
                All training programs
              </Link>
            </div>
          </div>
        </article>
      </div>
    </TrainingPage>
  );
}
