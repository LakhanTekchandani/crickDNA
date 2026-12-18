import { Router } from "express";
import mongoose from "mongoose";
import { Assessment } from "./assessments.js";
import { User } from "./user.js";
import { AuthWindow } from "./authWindow.js";
import { clearSessionCookie, confirmAccountPassword, requireUser, requireVerified } from "./auth.js";
import { hasTrainingAccess } from "./trainingAccess.js";
import { Profile } from "./profile.js";
import { Enrollment, HealthScreening, OnboardingDraft, ReadinessCheck, WorkoutSession } from "./playerRecords.js";
import { onboardingSteps, safetyResolved, type Answers } from "./onboardingSpec.js";
import { programs } from "./programs.js";
import { eligibleExercises, reviewedWorkoutPolicies, validateWorkout } from "./workoutPolicy.js";

const oneDay = 86_400_000;
export const readinessOptions = {
  currentPain: ["No", "Yes", "Unsure", "Prefer not to answer"],
  currentInjury: ["No change or new injury", "New or changed injury", "Unsure", "Prefer not to answer"],
  fatigue: ["Low", "Moderate", "High", "Not sure"],
  recovery: ["Recovered", "Partly recovered", "Not recovered", "Not sure"],
  recentLoad: ["None", "Light", "Moderate", "High", "Not sure"],
};
const allowedEquipment = onboardingSteps[3].fields.find(field => field.key === "equipmentAccess")?.options ?? [];

export function readinessAnswers(value: unknown): Answers | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const input = value as Record<string, unknown>;
  for (const [key, options] of Object.entries(readinessOptions)) {
    if (!options.some(option => option === input[key])) return null;
  }
  const { sessionMinutes, equipmentAccess } = input;
  if (typeof sessionMinutes !== "number" || !Number.isInteger(sessionMinutes) || sessionMinutes < 1 ||
      sessionMinutes > 90 || !Array.isArray(equipmentAccess) || !equipmentAccess.length ||
      equipmentAccess.length !== new Set(equipmentAccess).size ||
      !equipmentAccess.every(item => allowedEquipment.includes(item)) ||
      (equipmentAccess.length > 1 && equipmentAccess.includes("None/bodyweight"))) return null;
  return {
    ...Object.fromEntries(Object.keys(readinessOptions).map(key => [key, input[key] as string])),
    sessionMinutes, equipmentAccess,
  };
}

export function readinessSafe(answers: Answers) {
  return answers.currentPain === "No" && answers.currentInjury === "No change or new injury" &&
    !["High", "Not sure"].includes(String(answers.fatigue)) &&
    ["Recovered", "Partly recovered"].includes(String(answers.recovery)) &&
    !["High", "Not sure"].includes(String(answers.recentLoad));
}

export const playerTraining = Router();
playerTraining.use(requireUser, requireVerified);

playerTraining.delete("/account", async (req, res) => {
  const userId = res.locals.user.id;
  if (req.body?.confirmed !== true) return res.status(400).json({ error: "Confirm account deletion first." });
  const windowMs = 15 * 60_000;
  const window = Math.floor(Date.now() / windowMs);
  const counter = await AuthWindow.findOneAndUpdate({ _id: `delete:${window}:${userId}` }, {
    $inc: { hits: 1 }, $setOnInsert: { expiresAt: new Date((window + 1) * windowMs) },
  }, { upsert: true, returnDocument: "after" });
  if (counter.hits > 5) return res.status(429).json({ error: "Too many attempts. Please retry later." });
  if (!await confirmAccountPassword(userId, req.body.password)) return res.status(401).json({ error: "Incorrect password." });
  await mongoose.connection.transaction(async session => {
    const filter = { userId };
    await WorkoutSession.deleteMany(filter, { session });
    await ReadinessCheck.deleteMany(filter, { session });
    await Enrollment.deleteMany(filter, { session });
    await OnboardingDraft.deleteMany(filter, { session });
    await HealthScreening.deleteMany(filter, { session });
    await Assessment.deleteMany(filter, { session });
    await Profile.deleteMany(filter, { session });
    const day = Math.floor(Date.now() / oneDay);
    await AuthWindow.deleteMany({ _id: { $in: [`delete:${window}:${userId}`, `trainer:${day}:${userId}`, `assessment:${day}:${userId}`] } }, { session });
    await User.deleteOne({ _id: userId }, { session });
  });
  clearSessionCookie(res);
  res.sendStatus(204);
});

playerTraining.get("/readiness/options", (_req, res) => res.json({ fields: readinessOptions, equipment: allowedEquipment }));

playerTraining.get("/workouts", async (_req, res) => {
  const workouts = await WorkoutSession.find({ userId: res.locals.user.id }).sort({ createdAt: -1 }).limit(30).lean();
  res.json({ workouts });
});

async function currentWorkoutAccess(userId: string, readinessId: unknown) {
  const [allowed, check] = await Promise.all([
    hasTrainingAccess(userId), ReadinessCheck.exists({ _id: readinessId, userId, expiresAt: { $gt: new Date() } }),
  ]);
  return Boolean(allowed && check);
}

playerTraining.get("/workouts/active", async (req, res) => {
  const userId = res.locals.user.id;
  const program = programs.find(item => item.slug === req.query.program);
  if (!program) return res.status(400).json({ error: "Choose an active program." });
  const workout = await WorkoutSession.findOne({ userId, programSlug: program.slug, active: true }).lean();
  const canContinue = Boolean(res.locals.user.verified && workout && !workout.stopRequestedAt && await currentWorkoutAccess(userId, workout.readinessId));
  res.json({ workout, canContinue });
});

playerTraining.post("/enrollments", async (req, res) => {
  const userId = res.locals.user.id;
  if (!res.locals.user.verified) return res.status(403).json({ error: "Verify your email to enroll." });
  if (!await hasTrainingAccess(userId)) return res.status(403).json({ error: "Active Training access is required." });
  const program = programs.find(item => item.slug === req.body?.programSlug);
  const profile = await Profile.findOne({ userId }).lean();
  if (!program || !profile?.completedAt || profile.details?.cricketRole !== "Batsman") {
    return res.status(409).json({ error: "Complete a batting profile and choose an active program to enroll." });
  }
  const enrollment = await Enrollment.findOneAndUpdate({ userId, programSlug: program.slug }, {
    $setOnInsert: { userId, programSlug: program.slug },
  }, { upsert: true, returnDocument: "after" });
  res.json({ enrollment });
});

playerTraining.post("/readiness", async (req, res) => {
  const userId = res.locals.user.id;
  if (!res.locals.user.verified || !await hasTrainingAccess(userId)) {
    return res.status(403).json({ error: "Verify your email and confirm your Training access first." });
  }
  const answers = readinessAnswers(req.body);
  if (!answers) return res.status(400).json({ error: "Complete all readiness questions." });
  const [profile, screening] = await Promise.all([Profile.findOne({ userId }).lean(), HealthScreening.findOne({ userId }).lean()]);
  if (!profile?.completedAt || !profile.confirmedAgeAt || profile.details.age < 18 ||
      Date.now() - profile.confirmedAgeAt.valueOf() > 365 * oneDay) {
    return res.status(409).json({ error: "Complete or reconfirm your player profile first." });
  }
  if (!screening || !safetyResolved(screening.answers) || !readinessSafe(answers)) {
    await ReadinessCheck.deleteMany({ userId });
    return res.status(409).json({ error: "Training is paused. Resolve your screening or readiness before starting a workout." });
  }
  const check = await ReadinessCheck.create({ userId, answers, screeningAt: screening.checkedAt, expiresAt: new Date(Date.now() + 2 * 3_600_000) });
  res.status(201).json({ readinessId: check.id });
});

playerTraining.post("/workouts", async (req, res) => {
  const userId = res.locals.user.id;
  if (!res.locals.user.verified || !await hasTrainingAccess(userId)) {
    return res.status(403).json({ error: "Verify your email and confirm your Training access first." });
  }
  const { readinessId, programSlug } = req.body ?? {};
  if (typeof readinessId !== "string" || !/^[a-f0-9]{24}$/i.test(readinessId) ||
      !programs.some(item => item.slug === programSlug)) return res.status(400).json({ error: "Select an active program and valid readiness check." });
  const activeFilter = { userId, programSlug, active: true };
  const activeWorkout = await WorkoutSession.findOne(activeFilter).lean();
  if (activeWorkout) {
    const canContinue = !activeWorkout.stopRequestedAt && await currentWorkoutAccess(userId, activeWorkout.readinessId);
    return res.json({ workout: activeWorkout, canContinue });
  }
  const [screening, check, profile, enrollment, history] = await Promise.all([
    HealthScreening.findOne({ userId }).lean(),
    ReadinessCheck.findOne({ _id: readinessId, userId, expiresAt: { $gt: new Date() } }).lean(),
    Profile.findOne({ userId }).lean(),
    Enrollment.exists({ userId, programSlug }),
    WorkoutSession.find({ userId, completedAt: { $gte: new Date(Date.now() - 10 * oneDay) } })
      .sort({ completedAt: -1 }).limit(30).lean(),
  ]);
  if (!enrollment || !profile?.completedAt || profile.details.cricketRole !== "Batsman" || profile.details.age < 18 ||
      !profile.confirmedAgeAt || Date.now() - profile.confirmedAgeAt.valueOf() > 365 * oneDay ||
      !check || !screening || !safetyResolved(screening.answers) ||
      screening.checkedAt.valueOf() !== check.screeningAt.valueOf() || !readinessSafe(check.answers)) {
    return res.status(409).json({ error: "Complete enrollment, screening and a current readiness check first." });
  }
  const existing = await WorkoutSession.findOne({ userId, readinessId }).lean();
  if (existing) {
    if (existing.programSlug !== programSlug) return res.status(409).json({ error: "Start a new readiness check for this program." });
    return res.json({ workout: existing, canContinue: !existing.completedAt && !existing.stoppedAt && !existing.stopRequestedAt });
  }
  const policy = reviewedWorkoutPolicies.find(item => item.programSlug === programSlug);
  if (!policy) return res.status(409).json({ error: "Workout delivery is pending review for this program." });
  const exercises = eligibleExercises(policy, { ...profile.details, ...screening.answers }, check.answers);
  if (!exercises.length || !policy.allowedFatigue.includes(check.answers.fatigue) ||
      !policy.allowedRecovery.includes(check.answers.recovery) || !policy.allowedRecentLoad.includes(check.answers.recentLoad) ||
      (history[0]?.completedAt && Date.now() - history[0].completedAt.valueOf() < policy.minHoursSinceWorkout * 3_600_000)) {
    return res.status(409).json({ error: "There is no reviewed workout for the current equipment or workload." });
  }
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) return res.status(503).json({ error: "The AI Trainer is unavailable." });
  try {
    const result = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        model: process.env.GROQ_TRAINER_MODEL?.trim() || "qwen/qwen3.8-27b",
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: "Plan a cricket workout only within the supplied reviewed limits. Return a JSON object with steps containing exerciseId, sets, reps, restSeconds, durationMinutes, and intensity. Use integer values within the supplied ranges. Keep total duration and workload within policy. Never add exercises or health advice. If no suitable plan, return empty steps." },
          { role: "user", content: JSON.stringify({
            programSlug, age: profile.details.age, experience: screening.answers.trainingExperience, goal: profile.details.primaryGoal,
            readiness: check.answers, reviewedExercises: exercises,
            limits: { maxTotalSets: policy.maxTotalSets, maxSessionMinutes: policy.maxSessionMinutes },
            history: history.map(item => ({
              programSlug: item.programSlug, completedAt: item.completedAt,
              steps: item.plan.steps.map(({ exerciseId, sets, reps, intensity, durationMinutes }: Record<string, unknown>) =>
                ({ exerciseId, sets, reps, intensity, durationMinutes })),
              feedback: item.feedback && { difficulty: item.feedback.difficulty, fatigue: item.feedback.fatigue, discomfort: item.feedback.discomfort },
            })),
          }) },
        ],
      }),
    });
    if (!result.ok) throw new Error("Provider unavailable");
    const body = await result.json();
    const steps = validateWorkout(JSON.parse(body.choices?.[0]?.message?.content ?? "{}"), exercises, policy, check.answers.sessionMinutes);
    if (!steps) return res.status(422).json({ error: "The Trainer could not validate a suitable workout." });
    const [currentCheck, stillHasAccess] = await Promise.all([
      ReadinessCheck.exists({ _id: readinessId, userId, expiresAt: { $gt: new Date() } }),
      hasTrainingAccess(userId),
    ]);
    if (!currentCheck || !stillHasAccess) {
      return res.status(409).json({ error: "Recheck your readiness and Training access before starting a workout." });
    }
    const workout = await WorkoutSession.findOneAndUpdate({ userId, readinessId }, {
      $setOnInsert: { userId, readinessId, programSlug, active: true, plan: { steps, reviewVersion: policy.reviewVersion } },
    }, { upsert: true, returnDocument: "after" });
    if (workout.programSlug !== programSlug) return res.status(409).json({ error: "Start a new readiness check for this program." });
    res.json({ workout, canContinue: !workout.completedAt && !workout.stoppedAt && !workout.stopRequestedAt });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) {
      const workout = await WorkoutSession.findOne(activeFilter).lean();
      if (workout) return res.json({ workout, canContinue: !workout.stopRequestedAt && await currentWorkoutAccess(userId, workout.readinessId) });
    }
    res.status(503).json({ error: "Workout personalization is unavailable. Please retry." });
  }
});

playerTraining.patch("/workouts/:id/progress", async (req, res) => {
  const { id } = req.params;
  const { completedSteps, stop } = req.body ?? {};
  if (!/^[a-f0-9]{24}$/i.test(id) || (stop !== true && (!Number.isInteger(completedSteps) || completedSteps < 0))) {
    return res.status(400).json({ error: "Enter valid workout progress." });
  }
  const userId = res.locals.user.id;
  const filter = { _id: id, userId, active: true };
  const previous = await WorkoutSession.findOne(filter).lean();
  if (!previous) return res.status(404).json({ error: "Active workout not found." });
  if (previous.stopRequestedAt) return res.json({ workout: previous, canContinue: false });
  if (stop === true) {
    const workout = await WorkoutSession.findOneAndUpdate(filter, { $set: { stopRequestedAt: new Date() } }, { returnDocument: "after" });
    if (!workout) return res.status(409).json({ error: "The workout changed. Reload to see its current state." });
    return res.json({ workout, canContinue: false });
  }
  if (!res.locals.user.verified || !await currentWorkoutAccess(userId, previous.readinessId)) {
    return res.status(409).json({ error: "This readiness check has ended. Close this workout before starting another." });
  }
  const completed = previous.completedExerciseIds ?? [];
  const planned: { exerciseId: string }[] = previous.plan.steps;
  if (completedSteps > Math.min(completed.length + 1, planned.length) || (!previous.startedAt && completedSteps !== 0)) {
    return res.status(409).json({ error: "Start the workout and complete each step in order." });
  }
  if (previous.startedAt && completedSteps <= completed.length) return res.json({ workout: previous, canContinue: true });
  const workout = await WorkoutSession.findOneAndUpdate({ ...filter, stopRequestedAt: { $exists: false }, completedExerciseIds: completed }, {
    $set: { startedAt: previous.startedAt ?? new Date(), completedExerciseIds: planned.slice(0, completedSteps).map(step => step.exerciseId) },
  }, { returnDocument: "after" });
  if (!workout) return res.status(409).json({ error: "The workout changed in another tab. Reload to continue." });
  res.json({ workout, canContinue: true });
});

playerTraining.post("/workouts/:id/complete", async (req, res) => {
  const id = req.params.id;
  const { difficulty, fatigue, discomfort, notes, stopped, completedExerciseIds } = req.body ?? {};
  if (!/^[a-f0-9]{24}$/i.test(id) || !["Easy", "About right", "Hard"].includes(difficulty) ||
      (!Array.isArray(completedExerciseIds) || completedExerciseIds.some(item => typeof item !== "string")) ||
      typeof stopped !== "boolean" || !readinessOptions.fatigue.includes(fatigue) || !["No", "Yes", "Unsure"].includes(discomfort) ||
      (notes !== undefined && (typeof notes !== "string" || notes.length > 500))) {
    return res.status(400).json({ error: "Complete the workout feedback fields." });
  }
  const filter = { _id: id, userId: res.locals.user.id };
  const previous = await WorkoutSession.findOne(filter);
  if (!previous) return res.status(404).json({ error: "Workout not found." });
  if (previous.completedAt || previous.stoppedAt) return res.json({ workout: previous });
  const plannedIds = previous.plan.steps.map((step: { exerciseId: string }) => step.exerciseId);
  if (completedExerciseIds.length > plannedIds.length ||
      completedExerciseIds.some((exercise, index) => exercise !== plannedIds[index]) ||
      (!stopped && completedExerciseIds.length !== plannedIds.length) ||
      (previous.active && (completedExerciseIds.length !== previous.completedExerciseIds.length || Boolean(previous.stopRequestedAt) !== stopped))) {
    return res.status(400).json({ error: "Completed exercise IDs must match the workout steps." });
  }
  const workout = await WorkoutSession.findOneAndUpdate({
    ...filter, completedAt: { $exists: false }, stoppedAt: { $exists: false },
    ...(previous.active ? { completedExerciseIds, stopRequestedAt: { $exists: stopped } } : {}),
  }, {
    $set: { [stopped ? "stoppedAt" : "completedAt"]: new Date(), completedExerciseIds,
      feedback: { difficulty, fatigue, discomfort, notes } }, $unset: { active: 1 },
  }, { returnDocument: "after" }) ?? await WorkoutSession.findOne(filter);
  if (!workout) return res.status(404).json({ error: "Workout not found." });
  if (!workout.completedAt && !workout.stoppedAt) return res.status(409).json({ error: "The workout changed. Reload before saving feedback." });
  if (stopped || discomfort !== "No") await ReadinessCheck.deleteMany({ userId: res.locals.user.id });
  res.json({ workout });
});
