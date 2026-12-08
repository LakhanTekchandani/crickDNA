import { AuthForm } from "@/components/auth/AuthForm";
import { TrainingPage } from "@/components/training/TrainingPage";

export const metadata = { title: "Create an account | CrickDNA" };

export default function Page() {
  return <TrainingPage title="Create an account" section="Signup"><AuthForm signup /></TrainingPage>;
}
