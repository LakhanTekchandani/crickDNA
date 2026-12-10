import { SessionProvider } from "@/components/auth/Session";
import type { Metadata } from "next";
import "./globals.css";
import { LandingExperience } from "@/components/landing/LandingExperience";

export const metadata: Metadata = {
  title: "CrickDNA — Cricket Intelligence & Performance Platform",
  description:
    "CrickDNA is a modern cricket technology platform focused on cricket performance, player development, cricket intelligence, training, match analysis, and player-specific insights.",
  keywords: [
    "Cricket Technology",
    "Cricket Analytics",
    "Player DNA",
    "Match Intelligence",
    "Biomechanics",
    "Cricket Training",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preload" as="image" href="/red-leather-ball.webp" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&family=Space+Grotesk:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased bg-[#070a12] text-slate-100 min-h-screen">
        <LandingExperience />
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  );
}
