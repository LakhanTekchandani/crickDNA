"use client";

import { useEffect, useRef, useState } from "react";
import { SplitFlapText } from "@/components/ui/SplitFlapText";
import styles from "./Landing.module.css";

const sessionKey = "crickdna_landing_played";

export function LandingExperience() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [reveal, setReveal] = useState(false);

  useEffect(() => {
    let mounted = true;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const element = dialog.current;
    async function play() {
      try {
        if (sessionStorage.getItem(sessionKey) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const ball = new Image();
        ball.src = "/red-leather-ball.webp";
        await ball.decode();
        if (!mounted || !element) return;
        sessionStorage.setItem(sessionKey, "true");
        element.showModal();
        timers.push(setTimeout(() => { if (element.open) setReveal(true); }, 1500));
        timers.push(setTimeout(() => element.close(), 4350));
      } catch {
        // The page stays accessible when storage or the photograph is unavailable.
      }
    }
    void play();
    return () => {
      mounted = false;
      timers.forEach(clearTimeout);
      element?.close();
    };
  }, []);

  return (
    <dialog ref={dialog} className={styles.studio} aria-label="CrickDNA introduction">
      <button className={styles.skip} onClick={() => dialog.current?.close()}>Skip intro</button>
      <div className={styles.stage}>
        <div className={styles.mark}>{reveal && <SplitFlapText text="CrickDNA" speed={18} />}</div>
        <div className={styles.flight} aria-hidden="true">
          <div className={styles.left} /><div className={styles.right} />
        </div>
      </div>
    </dialog>
  );
}
