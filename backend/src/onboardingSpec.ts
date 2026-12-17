const textOptions = {
  cricketRole: ["Batsman", "Bowler", "Wicketkeeper", "All-rounder"],
  battingHand: ["Right", "Left", "Both", "Not sure"],
  battingPosition: ["Top order (1–3)", "Middle order (4–7)", "Lower order (8–11)", "Not sure"],
  bowlingType: ["Fast", "Medium pace", "Finger spin", "Wrist spin", "Other", "Not sure"],
  playingLevel: ["Recreational/beginner", "School/college", "Club", "District", "State", "National/professional", "Other"],
  seasonStatus: ["Pre-season", "In-season", "Off-season", "Not sure"],
  fitnessLevel: ["Low", "Moderate", "Good", "Not sure"],
  trainingExperience: ["None", "Beginner", "Intermediate", "Advanced", "Not sure"],
  recentActivity: ["None", "Occasional", "Regular", "High load", "Not sure"],
  currentPain: ["No", "Yes", "Unsure", "Prefer not to answer"],
  currentInjury: ["No", "Yes", "Unsure", "Prefer not to answer"],
  pastInjury: ["No", "Yes", "Unsure", "Prefer not to answer"],
  limitations: ["None", "Yes", "Unsure", "Prefer not to answer"],
  medicalRestriction: ["No known restriction", "Clinician advised restriction", "Unsure", "Prefer not to answer"],
  primaryGoal: ["Strength", "Speed", "Agility", "Power", "General cricket fitness", "Not sure"],
  equipmentAccess: ["None/bodyweight", "Dumbbells", "Resistance bands", "Barbell/rack", "Gym machines", "Medicine ball", "Cones", "Cricket bat/ball", "Other"],
  availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  sessionMinutes: [15, 30, 45, 60, 90, "Flexible", "Not sure"],
  trainingLocation: ["Home", "Gym", "Cricket ground", "Mixed", "Other"],
} as const;

export type Field = {
  key: string; label: string;
  kind: "select" | "multiple" | "number" | "number-or-unsure" | "note" | "dates" | "permission";
  options?: readonly (string | number)[];
  required?: boolean;
  roles?: readonly string[];
  when?: { key: string; value: string };
};
const batting = ["Batsman", "Wicketkeeper", "All-rounder"];
const bowling = ["Bowler", "All-rounder"];

export const onboardingSteps: { title: string; fields: Field[] }[] = [
  { title: "Personal", fields: [
    { key: "age", label: "Age in whole years", kind: "number", required: true },
    { key: "heightCm", label: "Height in cm", kind: "number" },
    { key: "weightKg", label: "Weight in kg", kind: "number" },
  ] },
  { title: "Cricket", fields: [
    { key: "cricketRole", label: "Playing role", kind: "select", options: textOptions.cricketRole, required: true },
    { key: "battingHand", label: "Batting hand", kind: "select", options: textOptions.battingHand, roles: batting, required: true },
    { key: "battingPosition", label: "Batting position", kind: "select", options: textOptions.battingPosition, roles: batting, required: true },
    { key: "bowlingType", label: "Bowling type", kind: "select", options: textOptions.bowlingType, roles: bowling, required: true },
    { key: "playingLevel", label: "Playing level", kind: "select", options: textOptions.playingLevel, required: true },
    { key: "playingExperienceYears", label: "Playing experience in years", kind: "number-or-unsure", required: true },
    { key: "seasonStatus", label: "Season", kind: "select", options: textOptions.seasonStatus, required: true },
  ] },
  { title: "Fitness & safety", fields: [
    { key: "fitnessLevel", label: "Fitness", kind: "select", options: textOptions.fitnessLevel, required: true },
    { key: "trainingExperience", label: "Training experience", kind: "select", options: textOptions.trainingExperience, required: true },
    { key: "recentActivity", label: "Recent activity", kind: "select", options: textOptions.recentActivity, required: true },
    { key: "recentActivityNotes", label: "Recent activity notes", kind: "note" },
    { key: "currentPain", label: "Current pain", kind: "select", options: textOptions.currentPain, required: true },
    { key: "currentInjury", label: "Current injury", kind: "select", options: textOptions.currentInjury, required: true },
    { key: "currentInjuryBodyArea", label: "Current injury body area", kind: "note", when: { key: "currentInjury", value: "Yes" } },
    { key: "currentInjuryNotes", label: "Current injury notes", kind: "note", when: { key: "currentInjury", value: "Yes" } },
    { key: "pastInjury", label: "Past injury", kind: "select", options: textOptions.pastInjury, required: true },
    { key: "pastInjuryNotes", label: "Past injury notes", kind: "note", when: { key: "pastInjury", value: "Yes" } },
    { key: "limitations", label: "Physical limitations", kind: "select", options: textOptions.limitations, required: true },
    { key: "movementRestrictions", label: "Movement restrictions", kind: "note", when: { key: "limitations", value: "Yes" } },
    { key: "medicalRestriction", label: "Medical restriction", kind: "select", options: textOptions.medicalRestriction, required: true },
    { key: "healthConsent", label: "Allow CrickDNA to use my screening answers to personalize training", kind: "permission" },
  ] },
  { title: "Preferences", fields: [
    { key: "primaryGoal", label: "Primary goal", kind: "select", options: textOptions.primaryGoal, required: true },
    { key: "secondaryGoals", label: "Secondary goals", kind: "multiple", options: textOptions.primaryGoal },
    { key: "equipmentAccess", label: "Equipment", kind: "multiple", options: textOptions.equipmentAccess, required: true },
    { key: "trainingDaysPerWeek", label: "Training days per week", kind: "number-or-unsure", required: true },
    { key: "availableDays", label: "Available weekdays", kind: "multiple", options: textOptions.availableDays },
    { key: "sessionMinutes", label: "Session time (minutes)", kind: "select", options: textOptions.sessionMinutes, required: true },
    { key: "trainingLocation", label: "Training location", kind: "select", options: textOptions.trainingLocation, required: true },
    { key: "upcomingMatches", label: "Upcoming match dates", kind: "dates" },
  ] },
];

export type Answers = Record<string, string | number | boolean | string[]>;
export const healthKeys = new Set(onboardingSteps[2].fields.map(field => field.key));
export const currentPolicyVersion = "2026-12-14-v1";
const dimensions = { heightCm: [80, 250], weightKg: [25, 350] } as const;

function visible(field: Field, answers: Record<string, unknown>) {
  return (!field.roles || field.roles.some(role => role === answers.cricketRole)) &&
    (!field.when || answers[field.when.key] === field.when.value);
}

function date(value: unknown) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value);
  return Number.isFinite(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}

export function validateAnswers(input: unknown, requiredSteps = 0) {
  const answers: Answers = {};
  const errors: Record<string, string> = {};
  const warnings: string[] = [];
  const payload = input && typeof input === "object" && !Array.isArray(input) ? input as Record<string, unknown> : {};
  if (typeof payload.age === "number" && payload.age < 18) {
    return { answers, errors: { age: "Self-service training is for players 18 or older. Guardian onboarding is not available yet." }, warnings };
  }
  for (const [step, section] of onboardingSteps.entries()) {
    for (const field of section.fields) {
      const { key, kind, options } = field;
      if (!visible(field, payload)) continue;
      const value = payload[key];
      if (value === undefined || value === "" || (Array.isArray(value) && value.length === 0)) {
        if (field.required && step < requiredSteps) errors[key] = "Choose or enter a value.";
        continue;
      }
      const valid = kind === "select" ? options?.some(option => option === value)
        : kind === "multiple" ? Array.isArray(value) && value.length === new Set(value).size && value.every(item => typeof item === "string" && options?.includes(item))
        : kind === "note" ? typeof value === "string" && value.length <= 500
        : kind === "permission" ? typeof value === "boolean"
        : kind === "dates" ? value === "Not sure" || (Array.isArray(value) && value.length <= 30 && value.length === new Set(value).size && value.every(date))
        : (kind === "number-or-unsure" && value === "Not sure") || (typeof value === "number" && Number.isFinite(value));
      if (!valid) errors[key] = "Enter a valid value.";
      else answers[key] = typeof value === "string" ? value.trim() : value as Answers[string];
    }
  }
  const { age, playingExperienceYears, trainingDaysPerWeek, availableDays, primaryGoal, secondaryGoals, equipmentAccess } = answers;
  if (typeof age === "number" && (!Number.isInteger(age) || age < 18 || age > 120)) errors.age = "Enter a whole age from 18 to 120.";
  if (typeof playingExperienceYears === "number" && (playingExperienceYears < 0 || (typeof age === "number" && playingExperienceYears > age))) errors.playingExperienceYears = "Experience must be between zero and your age.";
  if (typeof trainingDaysPerWeek === "number" && (!Number.isInteger(trainingDaysPerWeek) || trainingDaysPerWeek < 1 || trainingDaysPerWeek > 7)) errors.trainingDaysPerWeek = "Choose 1–7 or Not sure.";
  if (Array.isArray(availableDays) && typeof trainingDaysPerWeek === "number" && availableDays.length > trainingDaysPerWeek) errors.availableDays = "Select no more weekdays than your days per week.";
  if (typeof primaryGoal === "string" && Array.isArray(secondaryGoals) && secondaryGoals.includes(primaryGoal)) errors.secondaryGoals = "Choose goals different from the primary goal.";
  if (Array.isArray(equipmentAccess) && equipmentAccess.length > 1 && equipmentAccess.includes("None/bodyweight")) errors.equipmentAccess = "Select bodyweight alone or choose the equipment you have.";
  for (const key of Object.keys(dimensions) as (keyof typeof dimensions)[]) {
    const value = answers[key];
    if (typeof value !== "number") continue;
    if (value <= 0) errors[key] = "Enter a positive value.";
    else if (value < dimensions[key][0] || value > dimensions[key][1]) warnings.push(key);
  }
  return { answers, errors, warnings };
}

export function safetyResolved(health: Answers) {
  return health.healthConsent === true && health.currentPain === "No" && health.currentInjury === "No" &&
    (health.pastInjury === "No" || health.pastInjury === "Yes") && health.limitations === "None" &&
    health.medicalRestriction === "No known restriction";
}
