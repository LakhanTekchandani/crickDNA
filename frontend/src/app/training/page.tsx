import { TrainingPage } from "@/components/training/TrainingPage";
import { Programs } from "@/components/training/Programs";

export const metadata = { title: "Training programs | CrickDNA" };

export default function Page() {
  return <TrainingPage title="Training programs"><Programs /></TrainingPage>;
}
