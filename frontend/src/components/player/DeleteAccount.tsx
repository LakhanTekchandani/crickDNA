"use client";

import { useState, type FormEvent } from "react";
import { accountRequest } from "@/lib/accountFlow";
import { clearAssessmentDraft } from "@/lib/assessmentDraft";
import styles from "../training/Training.module.css";

export function DeleteAccount() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function remove(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      await accountRequest("player-training/account", "DELETE", { password: form.get("password"), confirmed: form.has("confirmed") });
      clearAssessmentDraft();
      try { sessionStorage.removeItem("crickdna-account-destination"); } catch {}
      window.location.replace("/");
    } catch (problem) {
      setError((problem as Error).message);
      setBusy(false);
    }
  }
  return <details className="mt-6 border-t border-stone-300 pt-4">
    <summary>Delete account</summary>
    <form onSubmit={remove} className="mt-4 grid gap-3">
      <p>This permanently deletes your player profile, assessments and workout history.</p>
      <label className="grid gap-2">Current password<input name="password" autoComplete="current-password" type="password" required className="rounded border bg-white p-2 text-stone-900" /></label>
      <label className="flex items-start gap-2"><input name="confirmed" type="checkbox" required /> I confirm that I want to delete my account.</label>
      <button disabled={busy} className={styles.primary + " justify-self-start"}>{busy ? "Deleting…" : "Delete my account"}</button>
      {error && <p role="alert">{error}</p>}
    </form>
  </details>;
}
