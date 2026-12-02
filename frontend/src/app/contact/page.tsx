import { TrainingPage } from "@/components/training/TrainingPage";
import styles from "@/components/training/Training.module.css";
import { InquiryForm } from "./InquiryForm";

export const metadata = { title: "Contact | CrickDNA" };

export default function ContactPage() {
  return (
    <TrainingPage title="Contact CrickDNA" section="Contact">
      <section className={styles.sheet}>
        <h2>Prepare your inquiry</h2>
        <p className="my-4">Have a question about training or using CrickDNA at your club? You can check your inquiry here. Message delivery is coming soon.</p>
        <InquiryForm />
      </section>
    </TrainingPage>
  );
}
