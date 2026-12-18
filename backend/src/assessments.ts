import { Router, type RequestHandler } from "express";
import { model, Schema } from "mongoose";
import { requireUser, requireVerified } from "./auth.js";
import { evaluate, goals, levels, pain, roles } from "./evaluate.js";
import { interpretOpening } from "./assessmentOpening.js";
import { programs } from "./programs.js";

const schema = new Schema({
  userId: { type: Schema.Types.ObjectId, required: true, ref: "User" },
  requestId: { type: String, required: true },
  role: { type: String, required: true },
  level: { type: String, required: true },
  goal: { type: String, required: true },
  limitation: { type: String, required: true },
  status: { type: String, required: true, enum: ["recommended", "unmatched"] },
  programSlug: String,
  reason: { type: String, required: true },
  ruleVersion: { type: String, required: true }
}, { timestamps: true, versionKey: false });
schema.index({ userId: 1, requestId: 1 }, { unique: true });
schema.index({ userId: 1, createdAt: -1 });
export const Assessment = model("Assessment", schema);

const readAnswers: RequestHandler = (req, res, next) => {
  const answers = req.body?.answers;
  if (!Array.isArray(answers) || answers.length > 8 ||
      answers.some(a => typeof a !== "string" || !a.trim() || a.length > 600)) {
    res.status(400).json({ error: "Provide up to eight non-empty answers, each at most 600 characters." });
    return;
  }
  const state = evaluate(answers.map(answer => answer.trim()));
  if (state.history.length !== answers.length) {
    res.status(400).json({ error: "Invalid answer or unexpected extra response" });
    return;
  }
  res.locals.state = state;
  next();
};

function result({ role, level, goal, limitation }: Pick<ReturnType<typeof evaluate>, "role" | "level" | "goal" | "limitation">) {
  const program = role === "Batter" ? programs.find(item => item.goal === goal) : undefined;
  return {
    role, level, goal, limitation,
    ruleVersion: "preset-v1",
    status: program ? "recommended" : "unmatched",
    programSlug: program?.slug,
    reason: program ? program.focus : "No current program matches this role and priority."
  };
}

const readConfirmedResult: RequestHandler = (req, res, next) => {
  if (req.body?.summary === undefined) return readAnswers(req, res, next);
  const summary = req.body.summary;
  const fields = { role: roles, level: levels, goal: goals, limitation: pain.slice(0, 2) };
  if (!summary || typeof summary !== "object" || Object.keys(summary).length !== 4 ||
    Object.entries(fields).some(([key, values]) => !values.includes(summary[key])) || req.body.confirmed !== true) {
    res.status(400).json({ error: "Confirm a valid assessment result before saving it." });
    return;
  }
  res.locals.state = { ...summary, confirmed: "Yes, that’s right" };
  next();
};

export const assessments = Router();
assessments.post("/preview", readAnswers, (_req, res) => {
  const state: ReturnType<typeof evaluate> = res.locals.state;
  if (state.paused) {
    res.json({ status: "paused", reason: "Check with a physiotherapist before starting training." });
  } else if (state.confirmed === "Let me start again") {
    res.json({ status: "restart" });
  } else if (!state.confirmed) {
    res.json({ status: "question", question: state.question, choices: state.choices });
  } else {
    res.json({ ...result(state), program: state.program });
  }
});

assessments.use(requireUser, requireVerified);
assessments.post("/interpret", interpretOpening);
assessments.post("/", readConfirmedResult, async (req, res) => {
  const state: ReturnType<typeof evaluate> = res.locals.state;
  if (req.body.consent !== true || state.confirmed !== "Yes, that’s right") {
    res.status(400).json({ error: "Confirm your assessment and consent to saving it first." });
    return;
  }
  const requestId = req.get("Idempotency-Key");
  if (!requestId || !/^[a-zA-Z0-9_-]{16,100}$/.test(requestId)) {
    res.status(400).json({ error: "Provide a unique Idempotency-Key (16–100 letters, digits, - or _)." });
    return;
  }
  const data = result(state);
  const owner = { userId: res.locals.user.id, requestId };
  let saved;
  try {
    saved = await Assessment.findOneAndUpdate(owner,
      { $setOnInsert: { ...data, createdAt: new Date(), updatedAt: new Date() } },
      { upsert: true, returnDocument: "after", timestamps: false, runValidators: true });
  } catch (error) {
    if (!error || typeof error !== "object" || !("code" in error) || error.code !== 11000) throw error;
    saved = await Assessment.findOne(owner);
    if (!saved) throw error;
  }
  if (Object.entries(data).some(([key, value]) => saved.get(key) !== value)) {
    res.status(409).json({ error: "This key was used for a different result." });
    return;
  }
  res.json({ assessment: saved });
});

assessments.get("/latest", async (_req, res) => {
  const assessment = await Assessment.findOne({ userId: res.locals.user.id }).sort({ createdAt: -1, _id: -1 });
  if (!assessment) {
    res.status(404).json({ error: "No saved assessment" });
    return;
  }
  res.json({ assessment });
});
