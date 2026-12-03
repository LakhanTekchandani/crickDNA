import { Programs } from "@/components/training/Programs";

export function TrainingSection() {
  return (
    <section id="training" className="border-t border-[#a6aba1] bg-[#faf8f2] text-[#171c19] px-[5vw]">
      <div className="mx-auto max-w-[82rem] space-y-8">
        <h2 data-reveal="rise" className="font-serif text-4xl md:text-5xl">Cricket training programs</h2>
        <Programs />
      </div>
    </section>
  );
}
