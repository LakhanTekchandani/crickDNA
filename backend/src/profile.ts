import { Router } from "express";
import mongoose, { model, Schema } from "mongoose";
import { HealthScreening, OnboardingDraft, ReadinessCheck } from "./playerRecords.js";
import { currentPolicyVersion, healthKeys, onboardingSteps, validateAnswers } from "./onboardingSpec.js";
import { requireUser, requireVerified } from "./auth.js";

const roles = ["Batter", "Bowler", "Wicketkeeper", "All-rounder"];
const levels = ["Beginner", "Club", "District", "State or higher"];
export const battingOrders = ["Top Order", "Middle Order", "Lower Order"];

export const Profile = model("Profile", new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  role: { type: String, enum: roles },
  level: { type: String, enum: levels },
  battingOrder: { type: String, enum: battingOrders },
  details: Schema.Types.Mixed,
  schemaVersion: Number,
  completedAt: Date,
  confirmedAgeAt: Date,
}, { timestamps: true, versionKey: false }));

export const profile = Router();
profile.get("/options", (_req, res) => res.json({
  steps: onboardingSteps, privacyUrl: process.env.CRICKDNA_PRIVACY_URL || null,
}));
profile.use(requireUser, requireVerified);

profile.get("/draft", async (_req, res) => {
  const id = res.locals.user.id;
  const [draft, saved, screening] = await Promise.all([
    OnboardingDraft.findOne({ userId: id }).lean(), Profile.findOne({ userId: id }).lean(),
    HealthScreening.findOne({ userId: id }).lean(),
  ]);
  const legacy = saved && !saved.completedAt ? {
    cricketRole: saved.role === "Batter" ? "Batsman" : saved.role,
    playingLevel: saved.level === "Beginner" ? "Recreational/beginner" : saved.level === "State or higher" ? "State" : saved.level,
    battingPosition: { "Top Order": "Top order (1–3)", "Middle Order": "Middle order (4–7)", "Lower Order": "Lower order (8–11)" }[saved.battingOrder ?? ""],
  } : {};
  res.json({
    draft: draft ? { answers: draft.answers, step: draft.step, revision: draft.revision ?? 0 } : null,
    saved: { ...legacy, ...saved?.details, ...screening?.answers },
    completed: Boolean(saved?.completedAt),
    warnings: validateAnswers(draft?.answers ?? saved?.details).warnings,
  });
});

profile.patch("/draft", async (req, res) => {
  const { step, checks = 0, revision } = req.body ?? {};
  if (!Number.isInteger(revision) || revision < 0 || !Number.isInteger(step) || step < 0 || step > onboardingSteps.length ||
      !Number.isInteger(checks) || checks < 0 || checks > onboardingSteps.length) {
    return res.status(400).json({ error: "Invalid onboarding step." });
  }
  const result = validateAnswers(req.body.answers, checks);
  if (Object.keys(result.errors).length) return res.status(400).json(result);
  if (typeof result.answers.age !== "number") {
    return res.status(400).json({ errors: { age: "Confirm your age first." } });
  }
  const owner = { userId: res.locals.user.id };
  try {
    const update = await OnboardingDraft.updateOne({ ...owner, ...(revision === 0 ?
      { $or: [{ revision: 0 }, { revision: { $exists: false } }] } : { revision }) }, {
      $set: { answers: result.answers, step }, $inc: { revision: 1 },
    }, { upsert: revision === 0 });
    if (!update.matchedCount && !update.upsertedCount) {
      return res.status(409).json({ error: "This draft changed in another tab. Reload before saving." });
    }
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === 11000) {
      return res.status(409).json({ error: "This draft changed in another tab. Reload before saving." });
    }
    throw error;
  }
  res.json({ saved: true, warnings: result.warnings, revision: revision + 1 });
});

profile.post("/complete", async (req, res) => {
  const outcome = validateAnswers(req.body?.answers, onboardingSteps.length);
  if (Object.keys(outcome.errors).length) return res.status(400).json(outcome);
  if (req.body.confirmed !== true || (outcome.warnings.length && req.body.confirmMeasurements !== true)) {
    return res.status(400).json({ error: "Review and confirm your profile and any flagged measurements." });
  }
  const id = res.locals.user.id;
  const revision = req.body?.revision;
  if (!Number.isInteger(revision) || revision < 0) return res.status(400).json({ error: "Reload your current draft." });
  const details = Object.fromEntries(Object.entries(outcome.answers).filter(([key]) => !healthKeys.has(key)));
  const health = Object.fromEntries(Object.entries(outcome.answers).filter(([key]) => healthKeys.has(key)));
  if (health.healthConsent !== true) {
    for (const key of ["recentActivityNotes", "currentInjuryBodyArea", "currentInjuryNotes", "pastInjuryNotes", "movementRestrictions"]) delete health[key];
  }
  const now = new Date();
  const persisted = await mongoose.connection.transaction(async session => {
    const draft = await OnboardingDraft.findOne({ userId: id }).session(session);
    if ((draft?.revision ?? 0) !== revision) return false;
    await Profile.updateOne({ userId: id }, { $set: {
      details, schemaVersion: 1, completedAt: now, confirmedAgeAt: now,
    } }, { upsert: true, session });
    await HealthScreening.updateOne({ userId: id }, {
      $set: { answers: health, checkedAt: now, ...(health.healthConsent === true ? { consentVersion: currentPolicyVersion, consentAt: now } : {}) },
      ...(health.healthConsent !== true ? { $unset: { consentVersion: 1, consentAt: 1 } } : {}),
    }, { upsert: true, session });
    await ReadinessCheck.deleteMany({ userId: id }, { session });
    await OnboardingDraft.deleteOne({ userId: id }, { session });
    return true;
  });
  if (!persisted) return res.status(409).json({ error: "This draft changed in another tab. Reload before saving." });
  res.json({ saved: true });
});

profile.post("/withdraw-health-consent", async (_req, res) => {
  const id = res.locals.user.id;
  await mongoose.connection.transaction(async session => {
    await HealthScreening.updateOne({ userId: id }, {
      $set: { answers: { healthConsent: false }, checkedAt: new Date() },
      $unset: { consentVersion: 1, consentAt: 1 },
    }, { session });
    await ReadinessCheck.deleteMany({ userId: id }, { session });
    await OnboardingDraft.deleteOne({ userId: id }, { session });
  });
  res.json({ saved: true });
});
profile.get("/", async (_req, res) => {
  const record = await Profile.findOne({ userId: res.locals.user.id });
  if (!record) {
    res.status(404).json({ error: "Profile not created yet" });
    return;
  }
  res.json({ profile: record });
});

profile.put("/", async (req, res) => {
  if (await Profile.exists({ userId: res.locals.user.id, completedAt: { $exists: true } })) {
    return res.status(409).json({ error: "Use the profile editor to edit your completed profile." });
  }
  const { role, level, battingOrder } = req.body ?? {};
  if (!roles.includes(role) || !levels.includes(level) ||
      (battingOrder !== undefined && !battingOrders.includes(battingOrder))) {
    res.status(400).json({ error: "Invalid role, level or batting order", roles, levels, battingOrders });
    return;
  }
  const update = battingOrder
    ? { $set: { role, level, battingOrder } }
    : { $set: { role, level }, $unset: { battingOrder: 1 } };
  const record = await Profile.findOneAndUpdate({ userId: res.locals.user.id }, update, {
    upsert: true, runValidators: true, returnDocument: "after"
  });
  res.json({ profile: record });
});
