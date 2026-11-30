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
  return programs.find(item => item.slug === program) ?? notFound();
}
export async function generateMetadata({ params }: Props) {
  return { title: (await getProgram(params)).name + " | CrickDNA" };
}
export default async function Page({ params }: Props) {
  const program = await getProgram(params);
  return (
    <TrainingPage title={program.name}>
      <p>{program.description}</p>
      <h2 className="text-xl font-semibold">Training focus</h2>
      <p>{program.focus}</p>
      <div className="flex flex-wrap gap-5 text-emerald-300 underline">
        <Link href="/assessment">Check my program fit</Link>
        <Link href="/training">All training programs</Link>
      </div>
    </TrainingPage>
  );
}
