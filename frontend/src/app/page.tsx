import { ScrollEffects } from "@/components/sections/ScrollEffects";
import { GooeyNav } from "@/components/navigation/GooeyNav";
import { HeroSection } from "@/components/sections/HeroSection";
import { CricketIntelligence } from "@/components/sections/CricketIntelligence";
import { PlayerPerformance } from "@/components/sections/PlayerPerformance";
import { MatchIntelligence } from "@/components/sections/MatchIntelligence";
import { TrainingSection } from "@/components/sections/TrainingSection";
import { HowItWorks } from "@/components/sections/HowItWorks";
import { Footer } from "@/components/footer/Footer";

export default function Home() {
  return (
    <div className="relative min-h-screen bg-[#070a12] text-slate-100 selection:bg-emerald-500 selection:text-slate-950">
      {/* Main Navbar */}
      <GooeyNav />

      {/* Main Content */}
      <main className="relative z-10 home">
        <ScrollEffects />
        <HeroSection />
        <CricketIntelligence />
        <PlayerPerformance />
        <MatchIntelligence />
        <HowItWorks />
        <TrainingSection />
      </main>

      {/* Footer */}
      <Footer />

    </div>
  );
}
