"use client";
import { animate, useInView, useReducedMotion } from "framer-motion";
import { useRef, useEffect } from "react";
export function Counter({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const visible = useInView(ref, { once: true });
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!visible || reduced) return;
    const number = parseFloat(value);
    const digits = String(number).split(".")[1]?.length ?? 0;
    const suffix = value.slice(String(number).length);
    const animation = animate(0, number, {
      duration: 0.8,
      onUpdate: (n) => {
        if (ref.current) ref.current.textContent = n.toFixed(digits) + suffix;
      },
    });
    return () => animation.stop();
  }, [visible, reduced, value]);
  return <span ref={ref}>{value}</span>;
}
