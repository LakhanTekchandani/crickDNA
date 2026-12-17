"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

import { clearAssessmentDraft } from "@/lib/assessmentDraft";

type User = { id: string; email: string; verified?: boolean; verificationRequired?: boolean; fullName?: string };
type Action = "login" | "verify-email" | "logout";
type Session = {
  user: User | null;
  loading: boolean;
  authenticate: (action: Action, credentials?: { email: string; password: string } | { token: string }) => Promise<User | null>;
};
const Context = createContext<Session | null>(null);

export function useSession() {
  const value = useContext(Context);
  if (!value) throw new Error("Session provider missing");
  return value;
}

async function request(action: Action | "me", body?: object): Promise<User | null> {
  const response = await fetch("/api/auth/" + action, {
    method: action === "me" ? "GET" : "POST",
    credentials: "include",
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
    headers: body ? { "Content-Type": "application/json" } : {},
    body: JSON.stringify(body)
  }).catch(() => null);
  if (!response || response.status >= 500) throw new Error("Could not reach CrickDNA. Please try again.");
  if (response.status === 204 || (action === "me" && response.status === 401)) return null;
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.user) throw new Error(result?.error || "Account service unavailable. Please try again.");
  return result.user;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const pending = useRef(false);
  const version = useRef(0);

  const refresh = useCallback(async () => {
    if (pending.current) return;
    const id = ++version.current;
    try {
      const current = await request("me");
      if (id === version.current) setUser(current);
    } catch {
      // A temporary network failure does not confirm logout.
    } finally {
      if (id === version.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initial = window.setTimeout(refresh, 0);
    window.addEventListener("focus", refresh);
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, 300000);
    return () => {
      window.removeEventListener("focus", refresh);
      window.clearInterval(timer);
      window.clearTimeout(initial);
    };
  }, [refresh]);

  const authenticate: Session["authenticate"] = async (action, credentials) => {
    if (pending.current) throw new Error("Please wait for the current request.");
    pending.current = true;
    version.current++;
    try {
      const account = await request(action, credentials);
      setUser(account);
      if (action === "logout") {
        try {
          clearAssessmentDraft();
          sessionStorage.removeItem("crickdna-account-destination");
        } catch {}
        window.dispatchEvent(new Event("crickdna-clear-private-state"));
      }
      return account;
    } finally {
      pending.current = false;
      setLoading(false);
    }
  };

  return <Context.Provider value={{ user, loading, authenticate }}>{children}</Context.Provider>;
}
