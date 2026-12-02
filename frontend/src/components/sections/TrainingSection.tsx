import { Programs } from "@/components/training/Programs";

export function TrainingSection() {
  return (
    <section id="training" className="border-t border-[#a6aba1] bg-[#29332b] px-[5vw] py-16">
      <div className="mx-auto max-w-[82rem] space-y-6">
        <h2 className="text-3xl font-bold">Cricket training programs</h2>
        <Programs />
      </div>
    </section>
  );
}
