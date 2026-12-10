import styles from "@/components/training/Training.module.css";
import Link from "next/link";
import { notFound } from "next/navigation";
import { programs } from "@/lib/training";
import { TrainingPage } from "@/components/training/TrainingPage";

const phases = ["Warm-up", "Main workout", "Cool-down"];
const samples = [
  [
    [
      "Progressive Light Jog / Shuttle Jog",
      "Dynamic Leg Swings",
      "Walking Lunge with Rotation",
    ],
    ["Back Squat", "Front Squat", "Overhead Squat"],
    ["Hamstring Stretch", "Hip Flexor Stretch", "Quadriceps Stretch"],
  ],
  [
    [
      "Dynamic Leg Swings (Forward & Lateral)",
      "Walking Knee Hugs",
      "Walking Quad Stretch with Reach",
    ],
    [
      "Falling Start Acceleration Drill",
      "3-Point Sprint Start",
      "Band-Resisted Acceleration Sprint",
    ],
    [
      "Standing Quadriceps Stretch",
      "Standing Hamstring Stretch",
      "Kneeling Hip Flexor Stretch",
    ],
  ],
];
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
          {phases.map((phase, i) => (
            <a key={phase} href={"#phase-" + i}>
              {phase}
            </a>
          ))}
        </nav>
        <article className={styles.sheet}>
          <div className={styles.detail}>
            <h2>{program.goal}</h2>
            <p>{program.description}</p>
            <h3>Training focus</h3>
            <p>{program.focus}</p>
            <h3>What you’ll work on</h3>
            <p>{program.outcomes}</p>
            <h3>Exercise library preview</h3>
            {phases.map((phase, i) => (
              <section id={"phase-" + i} key={phase}>
                <h2>{phase}</h2>
                <ul>
                  {samples[program.slug === "batsman-strength" ? 0 : 1][i].map(
                    (name) => (
                      <li className="border-b border-stone-200 py-4" key={name}>
                        {name}
                      </li>
                    ),
                  )}
                </ul>
              </section>
            ))}
            <div className={styles.actions}>
              <Link className={styles.primary} href="/assessment">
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
