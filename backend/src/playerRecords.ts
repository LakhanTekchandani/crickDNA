import { model, Schema } from "mongoose";
import type { Answers } from "./onboardingSpec.js";

const owner = { type: Schema.Types.ObjectId, required: true, ref: "User" };
const answers = { type: Schema.Types.Mixed, required: true };
const options = { timestamps: true, versionKey: false } as const;

export const OnboardingDraft = model("OnboardingDraft", new Schema({
  userId: { ...owner, unique: true },
  answers,
  step: { type: Number, required: true },
  revision: Number,
}, options));

export const HealthScreening = model("HealthScreening", new Schema<{
  userId: Schema.Types.ObjectId;
  answers: Answers;
  consentVersion?: string;
  consentAt?: Date;
  checkedAt: Date;
}>({
  userId: { ...owner, unique: true },
  answers,
  consentVersion: String,
  consentAt: Date,
  checkedAt: { type: Date, required: true },
}, options));

export const ReadinessCheck = model("ReadinessCheck", new Schema({
  userId: owner,
  answers,
  screeningAt: { type: Date, required: true },
  expiresAt: { type: Date, required: true, expires: 0 },
}, options));

export const Enrollment = model("Enrollment", new Schema({
  userId: owner,
  programSlug: { type: String, required: true },
}, options).index({ userId: 1, programSlug: 1 }, { unique: true }));

export const WorkoutSession = model("WorkoutSession", new Schema({
  userId: owner,
  programSlug: { type: String, required: true },
  readinessId: { type: Schema.Types.ObjectId, required: true, unique: true },
  plan: { type: Schema.Types.Mixed, required: true },
  active: Boolean,
  starterVersion: String,
  startedAt: Date,
  stopRequestedAt: Date,
  completedAt: Date,
  stoppedAt: Date,
  completedExerciseIds: [String],
  feedback: Schema.Types.Mixed,
}, options).index({ userId: 1, createdAt: -1 })
  .index({ userId: 1, programSlug: 1, starterVersion: 1 }, { unique: true, partialFilterExpression: { starterVersion: { $exists: true } } })
  .index({ userId: 1, programSlug: 1 }, { unique: true, partialFilterExpression: { active: true } }));
