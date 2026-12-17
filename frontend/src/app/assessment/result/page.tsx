import { AssessmentResult } from "@/components/training/AssessmentResult";
import { TrainingPage } from "@/components/training/TrainingPage";

export const metadata = { title: "Assessment result | CrickDNA" };

export default function AssessmentResultPage() {
  return <TrainingPage title="Assessment result" section="Assessment">
    <AssessmentResult />
  </TrainingPage>;
}
