import { AssessmentFlow } from "@/components/training/AssessmentFlow";
import { TrainingPage } from "@/components/training/TrainingPage";

export const metadata = { title: "Free signup preview | CrickDNA" };

export default function Page() {
  return <TrainingPage title="Free signup preview"><AssessmentFlow signup /></TrainingPage>;
}
