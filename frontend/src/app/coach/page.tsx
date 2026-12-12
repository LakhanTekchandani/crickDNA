import { getProgramPreview } from "@/lib/training";
import { TrainingAccess } from "@/components/training/TrainingAccess";
import { TrainingPage } from "@/components/training/TrainingPage";

export const metadata = { title: "AI Trainer | CrickDNA" };

export default async function CoachPage({ searchParams }: { searchParams: Promise<{ program?: string }> }) {
  const program = getProgramPreview((await searchParams).program);
  return (
    <TrainingPage title="AI Trainer">
      <TrainingAccess trainer program={program} />
    </TrainingPage>
  );
}
