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
  return policy.exercises.filter(item =>
    catalogIds.has(item.exerciseId) && item.equipment.every(label => equipment.includes(label)) &&
    item.allowedTrainingExperience.some(level => level === profile.trainingExperience)
  );
}

function within(value: unknown, bounds: Bounds): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= bounds[0] && value <= bounds[1];
}

export function validateWorkout(input: unknown, exercises: readonly ExercisePolicy[], policy: ProgramPolicy, time: number) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const raw = (input as { steps?: unknown }).steps;
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 20) return null;
  const steps = [];
  const seen = new Set<string>();
  let minutes = 0;
  let sets = 0;
  for (const step of raw) {
    if (!step || typeof step !== "object") return null;
    const exercise = exercises.find(item => item.exerciseId === step.exerciseId);
    if (!exercise || seen.has(exercise.exerciseId) || !within(step.sets, exercise.sets) ||
        !within(step.reps, exercise.reps) || !within(step.restSeconds, exercise.restSeconds) ||
        !within(step.durationMinutes, exercise.durationMinutes) ||
        !exercise.intensity.some(level => level === step.intensity)) return null;
    seen.add(exercise.exerciseId);
    minutes += step.durationMinutes + ((step.sets - 1) * step.restSeconds) / 60;
    sets += step.sets;
    steps.push({
      exerciseId: exercise.exerciseId, technique: exercise.technique,
      sets: step.sets, reps: step.reps, restSeconds: step.restSeconds,
      durationMinutes: step.durationMinutes, intensity: step.intensity as string,
    });
  }
  return minutes <= Math.min(time, policy.maxSessionMinutes) && sets <= policy.maxTotalSets ? steps : null;
}
