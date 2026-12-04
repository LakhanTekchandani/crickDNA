"use client";

import { useEffect } from "react";

export function ScrollEffects() {
  useEffect(() => {
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        entry.target.classList.toggle("revealed", entry.isIntersecting);
      }
    });
    document.querySelectorAll(".home [data-reveal]").forEach(element => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  return null;
}
