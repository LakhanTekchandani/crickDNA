import { getProgramPreview } from "@/lib/training";
import { TrainingPage } from "@/components/training/TrainingPage";
import { TrainingAccess } from "@/components/training/TrainingAccess";
import { Programs } from "@/components/training/Programs";

export const metadata = { title: "Training programs | CrickDNA" };

export default async function Page({ searchParams }: { searchParams: Promise<{ program?: string }> }) {
  const program = getProgramPreview((await searchParams).program);
  return (
    <TrainingPage title="Training programs">
      <TrainingAccess program={program} />
      <h2 id="available-programs" className="mb-3 text-2xl font-bold">Available programs</h2>
      <p className="mb-6 max-w-2xl text-lg leading-relaxed text-[#444b47]">
        Choose from two batting programs. Training for bowlers, wicketkeepers and all-rounders is in development.
      </p>
      <Programs />
    </TrainingPage>
  );
}
