import { Programs } from "@/components/training/Programs";
import { GrassField } from "@/components/ui/GrassField";

export function TrainingSection() {
  return (
    <section id="training" className="border-t border-slate-800 px-4 py-20">
      <div className="mx-auto max-w-5xl space-y-6">
        <h2 className="text-3xl font-bold">Cricket training programs</h2>
        <div aria-hidden="true" className="relative h-36 overflow-hidden rounded-2xl">
          <GrassField className="w-full h-full" bladeCount={180} />
        </div>
        <Programs />
      </div>
    </section>
  );
}
