import { AssessmentFlow } from "@/components/training/AssessmentFlow";
import { TrainingPage } from "@/components/training/TrainingPage";
export const metadata = { title: "Coach preview | CrickDNA" };
export default function Coach() {
  return (
    <TrainingPage title="Training coach" section="Coach">
      <AssessmentFlow chat />
    </TrainingPage>
  );
}
