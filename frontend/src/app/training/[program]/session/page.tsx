import { notFound } from "next/navigation";
import { WorkoutFlow } from "@/components/player/WorkoutFlow";
import { TrainingPage } from "@/components/training/TrainingPage";
import { getProgramPreview, programs } from "@/lib/training";

export function generateStaticParams() {
  return programs.map(({ slug }) => ({ program: slug }));
}

export default async function SessionPage({ params }: { params: Promise<{ program: string }> }) {
  const program = getProgramPreview((await params).program);
  if (!program) notFound();
  return <TrainingPage title="Training session"><WorkoutFlow program={program} /></TrainingPage>;
}
