import Image from "next/image";
import { TrainingPage } from "@/components/training/TrainingPage";
import styles from "@/components/training/Training.module.css";
import { InquiryForm } from "./InquiryForm";

export const metadata = { title: "Contact | CrickDNA" };

export default function ContactPage() {
  return (
    <TrainingPage title="Contact CrickDNA" section="Contact">
      <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr]">
        <section className={styles.sheet}>
          <h2>Ask about <em className="text-[#982d2c]">training.</em></h2>
          <p className="my-4">Tell us what you’re working on or how your club plans to use CrickDNA. You can check your draft here. Message delivery is coming soon.</p>
          <InquiryForm />
        </section>
        <div className="grid min-h-36 grid-cols-[3fr_2fr] gap-3 sm:min-h-56 lg:grid-cols-1 lg:grid-rows-[3fr_2fr]">
          <div className="relative">
            <Image src="/batting-practice.webp" alt="Batter taking guard at the crease" fill sizes="(min-width: 1024px) 41vw, 54vw" className="rounded-xl object-cover object-[50%_82%]" />
          </div>
          <div className="relative">
            {/* Sudhakar Chandra, https://unsplash.com/photos/euwSpNi8K2s */}
            <Image src="/rajgir-stadium.webp" alt="Stumps on the pitch at Rajgir stadium" fill sizes="(min-width: 1024px) 41vw, 36vw" className="rounded-xl object-cover object-[60%_70%]" />
          </div>
        </div>
      </div>
    </TrainingPage>
  );
}
