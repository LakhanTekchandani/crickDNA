import { AuthForm } from "@/components/auth/AuthForm";
import { TrainingPage } from "@/components/training/TrainingPage";

export const metadata = { title: "Log in | CrickDNA" };

export default function Page() {
  return <TrainingPage title="Log in" section="Login"><AuthForm /></TrainingPage>;
}
