"use client";
import {
  motion,
  useScroll,
  useTransform,
  useReducedMotion,
} from "framer-motion";
import { useRef } from "react";
import styles from "./Boundary.module.css";

export function Boundary() {
  const field = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: field,
    offset: ["start end", "end 76%"],
  });
  const reduced = useReducedMotion();
  const t = useTransform(scrollYProgress, [0, 1], [0.05, 0.83]);
  const left = useTransform(t, (v) => v * 1200);
  const top = useTransform(t, (v) => 250 - 560 * v * (1 - v));
  const angle = useTransform(t, (v) => v * 1250);
  const offset = useTransform(t, (v) => -120 + v * 200);
  return (
    <div ref={field} aria-hidden className={styles.field}>
      <svg viewBox="0 0 1200 400">
        <path
          id="rope"
          d="M0 250 Q600 -30 1200 250"
          stroke="#fff9ea"
          strokeWidth="3"
          fill="none"
        />
        <text
          dy="-46"
          fill="ivory"
          fontSize="17"
          fontWeight="700"
          letterSpacing="4"
        >
          <motion.textPath href="#rope" startOffset={reduced ? 0 : offset}>
            TRAIN SMARTER • PLAY BETTER • DISCOVER YOUR DNA • TRAIN SMARTER •
            PLAY BETTER
          </motion.textPath>
        </text>
        <motion.g style={{ x: reduced ? 996 : left, y: reduced ? 171 : top }}>
          <motion.image
            href="/red-leather-ball.webp"
            x="-39"
            y="-39"
            width="78"
            height="80"
            style={{ rotate: reduced ? 0 : angle }}
          />
        </motion.g>
      </svg>
      <div>
        Crick<em>DNA</em>
      </div>
    </div>
  );
}
