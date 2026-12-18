import { starterSequence } from "./starterSessions.js";
import { catalog } from "./programs.js";
import type { Answers } from "./onboardingSpec.js";

type Bounds = readonly [number, number];
export type ExercisePolicy = {
  exerciseId: string;
  technique: string;
  equipment: readonly string[];
  allowedTrainingExperience: readonly string[];
  sets: Bounds;
  reps: Bounds;
  restSeconds: Bounds;
  durationMinutes: Bounds;
  intensity: readonly string[];
};

export type ProgramPolicy = {
  programSlug: string;
  reviewVersion: string;
  exercises: readonly ExercisePolicy[];
  allowedFatigue: readonly string[];
  allowedRecovery: readonly string[];
  allowedRecentLoad: readonly string[];
  maxTotalSets: number;
  maxSessionMinutes: number;
  minHoursSinceWorkout: number;
};

// Catalog candidates require reviewed technique, suitability and dosage limits
// before a policy can enable automated workouts.
export const reviewedWorkoutPolicies: readonly ProgramPolicy[] = [];

export function eligibleExercises(policy: ProgramPolicy, profile: Answers, readiness: Answers) {
  if (profile.cricketRole !== "Batsman") return [];
  if (!Array.isArray(readiness.equipmentAccess)) return [];
  const equipment: string[] = readiness.equipmentAccess;
  const catalogIds = new Set(catalog.find(program => program.slug === policy.programSlug)?.exercises.map(item => item.id));
  const available = policy.exercises.filter(item =>
    catalogIds.has(item.exerciseId) && item.equipment.every(label => equipment.includes(label)) &&
    item.allowedTrainingExperience.some(level => level === profile.trainingExperience)
  );
  const sequence = starterSequence(policy.programSlug, readiness);
  const selected = sequence.flatMap(step => {
    const match = available.find(item => item.exerciseId === step.exerciseId);
    return match ? [{ ...step, ...match, minimumRest: step.restSeconds }] : [];
  });
  return selected.length === sequence.length ? selected : [];
}

function within(value: unknown, bounds: Bounds): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= bounds[0] && value <= bounds[1];
}

export function validateWorkout(input: unknown, exercises: ReturnType<typeof eligibleExercises>, policy: ProgramPolicy, time: number) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const raw = (input as { steps?: unknown }).steps;
  if (!Array.isArray(raw) || raw.length === 0 || raw.length !== exercises.length) return null;
  const steps = [];
  const seen = new Set<string>();
  let minutes = 0;
  let sets = 0;
  for (const [index, step] of raw.entries()) {
    if (!step || typeof step !== "object") return null;
    const exercise = exercises[index];
    if (!exercise || step.exerciseId !== exercise.exerciseId || seen.has(exercise.exerciseId) ||
        step.sets !== 1 || !within(step.sets, exercise.sets) || step.reps > exercise.maximum ||
        step.restSeconds < exercise.minimumRest ||
        !within(step.reps, exercise.reps) || !within(step.restSeconds, exercise.restSeconds) ||
        !within(step.durationMinutes, exercise.durationMinutes) ||
        !exercise.intensity.some(level => level === step.intensity)) return null;
    seen.add(exercise.exerciseId);
    const sides = exercise.unit.includes("per side") || exercise.unit.includes("per leg") ? 2 : 1;
    if (exercise.unit.startsWith("seconds") && step.durationMinutes * 60 < sides * step.reps) return null;
    const breaks = exercise.unit === "10 m runs" ? step.reps - 1 : sides;
    minutes += step.durationMinutes + breaks * step.restSeconds / 60;
    sets += step.sets;
    steps.push({
      exerciseId: exercise.exerciseId, name: exercise.name, phase: exercise.phase, unit: exercise.unit, technique: exercise.technique,
      sets: step.sets, reps: step.reps, restSeconds: step.restSeconds,
      durationMinutes: step.durationMinutes, intensity: step.intensity as string,
    });
  }
  return minutes <= Math.min(time, policy.maxSessionMinutes) && sets <= policy.maxTotalSets ? steps : null;
}
