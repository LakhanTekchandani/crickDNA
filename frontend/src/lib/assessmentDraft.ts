import { evaluate, type Answers } from "./assessment";

const key = "crickdna-assessment-preview-v1";
const maxAgeMs = 24 * 60 * 60 * 1000;
type Draft = { answers: Answers; savedAt: number };
let memory: Draft | undefined;

export function readAssessmentDraft(): Answers {
  let draft: Draft | undefined = memory;
  try {
    const raw = sessionStorage.getItem(key);
    if (raw) draft = JSON.parse(raw);
  } catch {}
  if (draft && Number.isFinite(draft.savedAt) && Date.now() - draft.savedAt < maxAgeMs &&
      Array.isArray(draft.answers) && draft.answers.length <= 8 &&
      draft.answers.every(answer => typeof answer === "string" && answer.length <= 600)) return draft.answers;
  clearAssessmentDraft();
  return [];
}

export function saveAssessmentDraft(answers: Answers) {
  if (!answers.length) return clearAssessmentDraft();
  memory = { answers, savedAt: Date.now() };
  try { sessionStorage.setItem(key, JSON.stringify(memory)); } catch {}
}

export function clearAssessmentDraft() {
  memory = undefined;
  try { sessionStorage.removeItem(key); } catch {}
}

export function assessmentPrefill() {
  const result = evaluate(readAssessmentDraft());
  if (result.confirmed !== "Yes, that’s right" || result.paused) return null;
  const values = {
    cricketRole: result.role === "Batter" ? "Batsman" : result.role,
    playingLevel: result.level === "Beginner" ? "Recreational/beginner" : result.level === "State or higher" ? "State" : result.level,
    ...(result.goal === "Batting power" ? { primaryGoal: "Power" } : result.goal === "Speed between wickets" ? { primaryGoal: "Speed" } : {}),
  };
  return { values, recommendedProgram: result.program?.slug };
}
