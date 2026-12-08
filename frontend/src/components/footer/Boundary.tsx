"use client";

import Image from "next/image";
import { motion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import styles from "./Boundary.module.css";

export function Boundary() {
  const field = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: field,
    offset: ["start end", "end 92%"],
  });
  const x = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);
  const rotate = useTransform(scrollYProgress, [0, 1], [-520, 0]);
  const y = useTransform(scrollYProgress, progress => {
    const bounce = progress < .58 ? progress / .58 : (progress - .58) / .42;
    const height = progress < .58 ? 155 : 76;
    return -4 * height * bounce * (1 - bounce) + "%";
  });
  const lift = useTransform(scrollYProgress, [0, .8], ["90%", "0%"]);

  return (
    <div ref={field} aria-hidden="true" className={styles.field}>
      <div className={styles.track}>
        <motion.div style={{ x }}>
          <motion.div className={styles.ball} style={{ y, rotate }}>
            <Image src="/red-leather-ball.webp" alt="" fill sizes="72px" />
          </motion.div>
        </motion.div>
      </div>
      <div className={styles.mask}>
        <motion.div style={{ y: lift }}>Crick<em>DNA</em></motion.div>
      </div>
    </div>
  );
}
