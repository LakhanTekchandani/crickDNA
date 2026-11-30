import type { ReactNode } from "react";
import { GooeyNav } from "@/components/navigation/GooeyNav";
import { Footer } from "@/components/footer/Footer";

export function TrainingPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <GooeyNav />
      <main className="mx-auto min-h-screen max-w-4xl space-y-6 px-5 pb-20 pt-32">
        <h1 className="text-3xl font-bold md:text-5xl">{title}</h1>
        {children}
      </main>
      <Footer />
    </>
  );
}
