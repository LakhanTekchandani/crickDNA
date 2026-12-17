import { evaluate, readAssessmentHints, type Answers, type AssessmentHints } from "./assessment";

const key = "crickdna-assessment-preview-v1";
const handoffKey = "crickdna-confirmed-assessment-v1";
const maxAgeMs = 24 * 60 * 60 * 1000;
type Draft = { answers: Answers; savedAt: number; hints?: AssessmentHints };
let memory: Draft | undefined;

export function readAssessmentDraft(): { answers: Answers; hints?: AssessmentHints; savedAt?: number } {
  let draft: Draft | undefined = memory;
  try {
    const raw = sessionStorage.getItem(key);
    if (raw) draft = JSON.parse(raw);
  } catch {}
  if (draft && Number.isFinite(draft.savedAt) && Date.now() - draft.savedAt < maxAgeMs &&
      Array.isArray(draft.answers) && draft.answers.length <= 8 &&
      draft.answers.every(answer => typeof answer === "string" && answer.length <= 600)) {
    return { answers: draft.answers, hints: draft.answers.length ? readAssessmentHints(draft.hints) : undefined, savedAt: draft.savedAt };
  }
  memory = undefined;
  try { sessionStorage.removeItem(key); } catch {}
  return { answers: [] };
}

export function saveAssessmentDraft(answers: Answers, hints?: AssessmentHints) {
  if (!answers.length) return clearAssessmentDraft();
  memory = { answers, savedAt: Date.now(), hints };
  try { sessionStorage.setItem(key, JSON.stringify(memory)); } catch {}
}

export function clearAssessmentDraft() {
  memory = undefined;
  try {
    sessionStorage.removeItem(key);
    sessionStorage.removeItem(handoffKey);
  } catch {}
}

export type AssessmentSummary = { role: string; level: string; goal: string; limitation: string; programSlug?: string; assessedAt: number };

export function confirmedAssessment(): AssessmentSummary | null {
  const draft = readAssessmentDraft();
  const result = evaluate(draft.answers, draft.hints);
  if (result.confirmed === "Yes, that’s right" && !result.paused && draft.savedAt) {
    const { role, level, goal, limitation, program } = result;
    return { role, level, goal, limitation, programSlug: program?.slug, assessedAt: draft.savedAt };
  }
  try {
    const cached = JSON.parse(sessionStorage.getItem(handoffKey) ?? "null");
    if (cached && Date.now() - cached.savedAt < maxAgeMs) return cached.summary;
    sessionStorage.removeItem(handoffKey);
  } catch {}
  return null;
}

export function finishAssessmentHandoff(keepResult: boolean) {
  const summary = keepResult ? confirmedAssessment() : null;
  clearAssessmentDraft();
  if (summary) {
    try { sessionStorage.setItem(handoffKey, JSON.stringify({ summary, savedAt: Date.now() })); } catch {}
  }
}

export function assessmentPrefill() {
  const draft = readAssessmentDraft();
  const result = evaluate(draft.answers, draft.hints);
  if (result.confirmed !== "Yes, that’s right" || result.paused) return null;
  const values = {
    cricketRole: result.role === "Batter" ? "Batsman" : result.role,
    playingLevel: result.level === "Beginner" ? "Recreational/beginner" : result.level === "State or higher" ? "State" : result.level,
    ...(result.goal === "Batting power" ? { primaryGoal: "Power" } : result.goal === "Speed between wickets" ? { primaryGoal: "Speed" } : {}),
  };
  return { values, recommendedProgram: result.program?.slug };
}
