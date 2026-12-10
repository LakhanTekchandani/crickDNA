"use client";

import { useEffect, useRef, useState } from "react";
import { SplitFlapText } from "@/components/ui/SplitFlapText";
import styles from "./Landing.module.css";

const sessionKey = "crickdna_landing_played";

// Run while parsing the HTML, before the page behind the intro can paint.
const prepareIntro = `
  try {
    if (!sessionStorage.getItem("${sessionKey}") && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const marker = document.currentScript;
      marker.dataset.intro = "pending";
      setTimeout(() => delete marker.dataset.intro, 6000);
    }
  } catch {}
`;

export function LandingExperience() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [reveal, setReveal] = useState(false);

  useEffect(() => {
    let mounted = true;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const element = dialog.current;
    const marker = document.getElementById("intro-start");
    if (!element || !marker?.dataset.intro) return;

    async function play() {
      try {
        if (sessionStorage.getItem(sessionKey) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const ball = new Image();
        ball.src = "/red-leather-ball.webp";
        await ball.decode();
        if (!mounted || !element || !marker?.dataset.intro) return;
        element.showModal();
        sessionStorage.setItem(sessionKey, "true");
        timers.push(setTimeout(() => { if (element.open) setReveal(true); }, 1500));
        timers.push(setTimeout(() => element.close(), 4350));
      } catch {
        element?.close();
      } finally {
        if (mounted && marker) delete marker.dataset.intro;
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
    <>
      <script id="intro-start" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: prepareIntro }} />
      <dialog ref={dialog} className={styles.studio} aria-label="CrickDNA introduction">
        <div className={styles.stage}>
          <div className={styles.mark}>{reveal && <SplitFlapText text="CrickDNA" speed={18} />}</div>
          <div className={styles.flight} aria-hidden="true">
            <div className={styles.left} /><div className={styles.right} />
          </div>
        </div>
      </dialog>
    </>
  );
}
