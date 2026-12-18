import { catalog } from "./programs.js";
import type { Answers } from "./onboardingSpec.js";

// Adult pilot candidates. Publication requires a matching reviewed policy.
// Quantities are upper bounds from the pilot packet, not prescribed doses.
type Candidate = [string, string, number, string, number?];
const strength: Candidate[] = [
  ["Progressive Light Jog / Shuttle Jog", "seconds", 180, "Use a clear straight route at an easy effort."],
  ["Dynamic Leg Swings", "reps per leg", 5, "Use stable support and a controlled range."],
  ["Split Squat", "reps per side", 6, "Bodyweight only. Use support and stay in a comfortable range.", 60],
];
const band: Candidate = ["Pallof Press", "reps per side", 6, "Use a light band on a secure anchor. Keep your torso forward.", 60];
const supported: Candidate = ["Side Plank", "seconds per side", 10, "Keep the bottom knee supported.", 60];
const recovery: Candidate[] = [
  ["Hamstring Stretch", "seconds per leg", 15, "Stay in a comfortable range."],
  ["Deep Breathing Recovery", "seconds", 60, "Breathe at a relaxed pace."],
];
const speed: Candidate[] = [
  ["High Knees (March to Run Progression)", "seconds", 120, "March only. Start easy."],
  ["Dynamic Leg Swings (Forward & Lateral)", "reps per leg and direction", 5, "Use stable support as needed."],
  ["Lateral Shuffle", "5 m passes each way", 2, "Move easily and walk back to reset."],
  ["Falling Start Acceleration Drill", "10 m runs", 3, "Use controlled submaximal effort. Slow down gradually in the clear run-out.", 90],
  ["Standing Calf Stretch", "seconds per side", 15, "Stay in a comfortable range."],
  ["Diaphragmatic Recovery Breathing", "seconds", 60, "Breathe at a relaxed pace."],
];

export function starterSequence(slug: string, answers: Answers) {
  const program = catalog.find(item => item.slug === slug);
  if (!program || answers.clearSpace !== true) return [];
  const useBand = answers.secureBand === true && Array.isArray(answers.equipmentAccess)
    && answers.equipmentAccess.includes("Resistance bands");
  const candidates = slug === "batsman-strength"
    ? [...strength, useBand ? band : supported, ...recovery]
    : slug === "batsman-speed-agility" ? speed : [];
  return candidates.map(([name, unit, maximum, technique, restSeconds = 0]) => {
    const exercise = program.exercises.find(item => item.name === name);
    if (!exercise) throw new Error("Unrecognized starter exercise");
    return { exerciseId: exercise.id, name, phase: exercise.category, unit, maximum, technique, restSeconds };
  });
}
