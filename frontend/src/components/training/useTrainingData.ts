"use client";

import { useEffect, useState } from "react";

export function useTrainingData<T>(url: string, allowMissing = false) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    url: string;
    attempt: number;
    data?: T | null;
    error?: boolean;
  }>();
  const current = result?.url === url && result.attempt === attempt ? result : undefined;

  useEffect(() => {
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]);
    async function load() {
      try {
        const response = await fetch(url, { cache: "no-store", signal });
        if (!response.ok && !(allowMissing && response.status === 404)) throw new Error();
        const data = response.ok ? await response.json() as T : null;
        if (!controller.signal.aborted) setResult({ url, attempt, data });
      } catch {
        if (!controller.signal.aborted) setResult({ url, attempt, error: true });
      }
    }
    void load();
    return () => controller.abort();
  }, [url, attempt, allowMissing]);

  return {
    data: current?.data,
    error: current?.error,
    retry: () => setAttempt(value => value + 1),
  };
}
