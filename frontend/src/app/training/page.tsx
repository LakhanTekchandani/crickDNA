import { TrainingPage } from "@/components/training/TrainingPage";
import { Programs } from "@/components/training/Programs";

export const metadata = { title: "Training programs | CrickDNA" };

export default function Page() {
  return (
    <TrainingPage title="Training programs">
      <p className="mb-6 max-w-2xl text-lg leading-relaxed text-[#444b47]">
        Choose from two batting programs. Training for bowlers, wicketkeepers and all-rounders is in development.
      </p>
      <Programs />
    </TrainingPage>
  );
}
