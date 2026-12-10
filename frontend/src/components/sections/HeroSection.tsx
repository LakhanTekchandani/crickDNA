"use client";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import styles from "./Editorial.module.css";

export function HeroSection() {
  return (
    <section>
      <div className={styles.hero}>
        <Image
          src="/drive.webp"
          alt="A batter playing a cover drive"
          fill
          preload
          sizes="100vw"
        />
        <div className="relative">
          <h1>
            {["Every player", "has a", "different DNA."].map((line, i) => (
              <span key={line} className="block">
                {line.split(" ").map((word) => (
                  <span
                    key={word}
                    style={{
                      animationDelay: i * 140 + line.indexOf(word) * 12 + "ms",
                    }}
                  >
                    {word}{" "}
                  </span>
                ))}
              </span>
            ))}
          </h1>
          <p>Discover yours. Find the right training for your next innings.</p>
          <div className="flex items-center gap-5 flex-wrap">
            <Link
              className={styles.action}
              href="/assessment"
              onPointerMove={(e) => {
                if (
                  e.pointerType !== "mouse" ||
                  matchMedia("(prefers-reduced-motion: reduce)").matches
                )
                  return;
                const box = e.currentTarget.getBoundingClientRect();
                e.currentTarget.style.translate = [
                  (e.clientX - box.left - box.width / 2) * 0.09 + "px",
                  (e.clientY - box.top - box.height / 2) * 0.2 + "px",
                ].join(" ");
              }}
              onPointerLeave={(e) => (e.currentTarget.style.translate = "")}
            >
              Find my program <ArrowUpRight size={19} />
            </Link>
            <Link
              className="underline underline-offset-4 font-semibold"
              href="/training"
            >
              Browse programs
            </Link>
          </div>
        </div>
      </div>
      <nav className={styles.index} aria-label="On this page">
        <a href="#intelligence">The approach</a>
        <a href="#performance">Player scorecards</a>
        <a href="#match">Match reading</a>
        <a href="#training">Training programs</a>
      </nav>
    </section>
  );
}
