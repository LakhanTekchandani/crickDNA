"use client";
import {
  motion,
  useScroll,
  useTransform,
  useReducedMotion,
} from "framer-motion";
import { useRef } from "react";
import Link from "next/link";
import styles from "./Editorial.module.css";

export function MatchIntelligence() {
  const target = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target,
    offset: ["start 65%", "end 65%"],
  });
  const progress = useTransform(scrollYProgress, [0, 0.45, 0.85], [0, 0.55, 1]);
  const x = useTransform(progress, [0, 0.55, 1], [200, 184, 327]);
  const y = useTransform(progress, [0, 0.55, 1], [80, 279, 175]);
  const impact = useTransform(progress, [0.45, 0.55], [0, 1]);
  const reduced = useReducedMotion();
  return (
    <section id="match" className={styles.match} ref={target}>
      <svg
        viewBox="0 0 400 400"
        role="img"
        aria-label="Example delivery driven towards cover"
      >
        <circle cx="200" cy="200" r="195" fill="#375841" />
        <circle
          cx="200"
          cy="200"
          r="154"
          stroke="white"
          strokeDasharray="3 6"
          fill="none"
        />
        <rect x="166" y="65" width="68" height="270" fill="#dac289" />
        <path
          d="M150 100H250M150 300H250 M190 82H210M190 318H210"
          stroke="white"
          strokeWidth="3"
        />
        <motion.path
          d="M200 80L184 279L327 175"
          stroke="white"
          strokeWidth="3"
          fill="none"
          style={{ pathLength: reduced ? 1 : progress }}
        />
        <motion.circle
          cx="184"
          cy="279"
          r="16"
          stroke="white"
          fill="none"
          style={{ opacity: reduced ? 1 : impact }}
        />
        <motion.circle
          cx={reduced ? 327 : x}
          cy={reduced ? 175 : y}
          r="9"
          fill="#aa2222"
          stroke="white"
          strokeWidth="2"
        />
      </svg>
      <div>
        <div>
          <small>Example over · 0 0 0 1 4 1</small>
          <h2>Read the over.</h2>
          <p>
            Three dot balls. On the third, you drove to cover. Was there a
            single?
          </p>
        </div>
        <div data-scroll="step">
          <h2>Watch the first step.</h2>
          <p>
            You spotted the gap but left the crease late. In the nets, practise
            calling and moving as soon as you see the opening.
          </p>
        </div>
        <div data-scroll="step">
          <h2>Train the turn.</h2>
          <p>Work on acceleration and changing direction between wickets.</p>
          <Link
            className="underline font-bold"
            href="/training/batsman-speed-agility"
          >
            Explore speed &amp; agility ↗
          </Link>
        </div>
      </div>
    </section>
  );
}
