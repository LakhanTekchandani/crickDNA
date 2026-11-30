import { AssessmentFlow } from "@/components/training/AssessmentFlow";
import { TrainingPage } from "@/components/training/TrainingPage";

export const metadata = { title: "Find my training program | CrickDNA" };

export default function Page() {
  return <TrainingPage title="Find my training program"><AssessmentFlow /></TrainingPage>;
}
