import { masterExerciseEntries } from "./masterExerciseEntries.js";
import { catalog, programs } from "./programs.js";

const revision = "2.0";
const primaryRoles = {
  "batsman-strength": "BS",
  "batsman-speed-agility": "SA",
} as const satisfies Record<typeof programs[number]["slug"], string>;

function normalizedName(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export const masterExerciseCatalog = masterExerciseEntries.map(entry => {
  const roles: readonly string[] = entry.roles;
  const legacyExerciseIds = catalog.flatMap(program => {
    if (!roles.includes(primaryRoles[program.slug])) return [];
    if (entry.id === "CD-034") return program.exercises.map(exercise => exercise.id);
    if (!entry.name) return [];
    const name = normalizedName(entry.name);
    const match = program.exercises.filter(exercise => normalizedName(exercise.name) === name);
    return match.length === 1 ? [match[0].id] : [];
  });

  return {
    ...entry,
    revision,
    reviewStatus: "pending" as const,
    equipment: null,
    technique: null,
    restrictions: null,
    reviewer: null,
    legacyExerciseIds,
  };
});

export function masterExerciseSummary(program: typeof programs[number]["slug"]) {
  const role = primaryRoles[program];
  const entries = masterExerciseCatalog.filter(entry => (entry.roles as readonly string[]).includes(role));
  return {
    revision,
    pendingNamedRecords: entries.filter(entry => entry.name !== null).length,
    approvedForWorkouts: 0,
  };
}
