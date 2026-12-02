import Link from "next/link";
import { programs } from "@/lib/training";

export function Programs() {
  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2">
        {programs.map(program => (
          <article key={program.slug} className="border-t-2 border-[#d3e793] bg-[#17262c] p-6 space-y-3">
            <h3 className="font-serif text-3xl">{program.name}</h3>
            <p className="text-slate-300">{program.description}</p>
            <Link className="text-emerald-300 underline" href={`/training/${program.slug}`} aria-label={`Explore ${program.name}`}>Explore program</Link>
          </article>
        ))}
      </div>
      <div className="space-y-3 border-l-2 border-emerald-400 pl-5">
        <h3 className="text-xl font-semibold">Not sure which program is right for you?</h3>
        <p className="text-slate-300">Free AI Assessment · about 3 minutes. Try the guided preview before live AI is connected.</p>
        <Link className="inline-block rounded-lg bg-[#d3e793] px-5 py-3 font-bold text-slate-950" href="/assessment">Find My Training Program</Link>
      </div>
    </div>
  );
}
