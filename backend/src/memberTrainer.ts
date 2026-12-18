import { Router } from "express";
import { requireUser, requireVerified } from "./auth.js";
import { AuthWindow } from "./authWindow.js";
import { Profile } from "./profile.js";
import { programs } from "./programs.js";
import { trainerInstructions } from "./trainerInstructions.js";
import { hasTrainingAccess } from "./trainingAccess.js";

const questions = {
  role: "What is your main role in cricket?",
  battingOrder: "Where do you usually bat in the order?",
  experience: "What level of cricket or training experience do you have?",
  readiness: "Do you have any current pain, injury or limitation that affects training?",
  equipment: "What training equipment can you use today?",
  space: "What practice space or surface do you have today?",
  availability: "How much time do you have for a session today?",
} as const;

type Question = keyof typeof questions;
type Answers = Partial<Record<Question | "opening" | "presetGoal", string>>;
const defaultModel = "qwen/qwen3.8-27b";
const presetGoals = ["power", "speed", "other"];
const noMatch = "There isn’t a suitable match in the current batting catalog.";
const questionKeys = Object.keys(questions) as Question[];
const opening = "Tell me about your cricket. What are you working on right now, or what's been holding your performance back?";
const pause = "Training is paused. Speak to an appropriate health professional before continuing.";

function parseAnswers(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const answers = Object.entries(value) as [string, unknown][];
  if (answers.some(([key, answer]) =>
    !["opening", "presetGoal", ...questionKeys].includes(key) || typeof answer !== "string" ||
    !answer.trim() || answer.length > 600
  )) return null;
  return Object.fromEntries(answers) as Answers;
}

function validDecision(value: unknown, missing: Question[]) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const decision = value as Record<string, unknown>;
  const keys = Object.keys(decision).length;
  switch (decision.action) {
    case "ask":
      return keys === 2 && missing.some(key => key === decision.question);
    case "recommend":
      return keys === 2 && programs.some(program => program.slug === decision.program);
    case "pause":
    case "no-match":
      return keys === 1;
    default:
      return false;
  }
}

export const memberTrainer = Router();

memberTrainer.post("/", requireUser, requireVerified, async (req, res) => {
  const userId = res.locals.user.id;
  if (!await hasTrainingAccess(userId)) {
    res.status(403).json({ error: "An active training subscription is required." });
    return;
  }
  const answers = parseAnswers(req.body?.answers);
  const preset = req.body?.mode === "preset";
  if (!answers || (Object.keys(answers).length > 0 && !answers.opening) ||
      (answers.readiness && !["ready", "pause"].includes(answers.readiness)) ||
      (answers.presetGoal && (!preset || !presetGoals.includes(answers.presetGoal))) ||
      (answers.role && !["Batter", "Bowler", "Wicketkeeper", "All-rounder"].includes(answers.role))) {
    res.status(400).json({ error: "Invalid trainer answers." });
    return;
  }
  const source = preset ? "preset" : "ai";
  const ask = (key: Question) => res.json({ action: "ask", key, question: questions[key], source });
  const recommend = (program: typeof programs[number]) => res.json({
    action: "recommend", source,
    program: { slug: program.slug, name: program.name },
    message: program.focus,
  });
  if (!answers.opening) {
    res.json({ action: "ask", key: "opening", question: opening, source });
    return;
  }
  if (!answers.readiness) {
    ask("readiness");
    return;
  }
  if (answers.readiness === "pause") {
    res.json({ action: "pause", message: pause, source });
    return;
  }

  const profile = await Profile.findOne({ userId }).select("role level battingOrder details").lean();
  const savedRole = profile?.details?.cricketRole;
  const role = savedRole === "Batsman" ? "Batter" : (savedRole ?? profile?.role ?? answers.role);
  if (role && role !== "Batter") {
    res.json({ action: "no-match", message: noMatch, source });
    return;
  }

  const missing = questionKeys.filter(key => !answers[key] &&
    !(key === "role" && (savedRole || profile?.role)) &&
    !(key === "experience" && (profile?.details?.playingLevel || profile?.level)) &&
    !(key === "battingOrder" && (profile?.details?.battingPosition || profile?.battingOrder)));
  if (!role) {
    ask("role");
    return;
  }
  const requiredContext = missing.find(key => key === "equipment" || key === "space" || key === "availability");

  if (preset) {
    if (!answers.presetGoal) {
      res.json({ action: "ask", key: "presetGoal", question: "Which batting goal fits best?", source });
    } else if (answers.presetGoal === "other") {
      res.json({ action: "no-match", message: noMatch, source });
    } else {
      const slug = answers.presetGoal === "power" ? "batsman-strength" : "batsman-speed-agility";
      const program = programs.find(item => item.slug === slug);
      if (program) recommend(program);
      else res.json({ action: "no-match", message: noMatch, source });
    }
    return;
  }

  const apiKey = process.env.GROQ_API_KEY?.trim();
  const model = process.env.GROQ_TRAINER_MODEL?.trim() || defaultModel;
  if (!apiKey) {
    res.status(503).json({ error: "AI Trainer is temporarily unavailable.", presetAvailable: true });
    return;
  }
  const day = Math.floor(Date.now() / 86_400_000);
  const usage = await AuthWindow.findOneAndUpdate(
    { _id: `trainer:${day}:${userId}` },
    { $inc: { hits: 1 }, $setOnInsert: { expiresAt: new Date((day + 1) * 86_400_000) } },
    { upsert: true, returnDocument: "after" }
  );
  if (usage.hits > 30) {
    res.set("Retry-After", String(Math.ceil(((day + 1) * 86_400_000 - Date.now()) / 1000)));
    res.status(429).json({ error: "Daily AI Trainer limit reached.", presetAvailable: true });
    return;
  }

  const timeout = AbortSignal.timeout(8000);
  try {
    const reply = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      signal: timeout,
      body: JSON.stringify({
        model,
        temperature: 0.1,
        max_completion_tokens: 180,
        ...(model === defaultModel ? { reasoning_effort: "none" } : {}),
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: trainerInstructions },
          {
            role: "user",
            content: JSON.stringify({
              profile: {
                role, level: profile?.details?.playingLevel ?? profile?.level,
                battingOrder: profile?.details?.battingPosition ?? profile?.battingOrder,
              },
              answers, available_questions: missing,
              selected_program: programs.find(program => program.slug === req.body?.program)?.slug,
              programs: programs.map(({ slug, name, goal, description }) => ({ slug, name, goal, description })),
            }),
          },
        ],
      }),
    });
    if (reply.status === 429 || reply.status === 503) {
      res.status(503).json({ error: "AI Trainer is busy. Try again shortly.", presetAvailable: true });
      return;
    }
    if (!reply.ok) throw new Error("Provider request failed");
    const result = JSON.parse((await reply.json()).choices?.[0]?.message?.content ?? "{}");
    if (!validDecision(result, missing)) throw new Error("Invalid trainer response");
    if (result.action === "ask") {
      ask(result.question);
    } else if (result.action === "pause") {
      res.json({ action: "pause", message: pause, source });
    } else if (result.action === "recommend") {
      const program = programs.find(item => item.slug === result.program);
      if (!program) throw new Error("Program unavailable");
      if (requiredContext) ask(requiredContext);
      else recommend(program);
    } else {
      res.json({ action: "no-match", message: noMatch, source });
    }
  } catch {
    if (timeout.aborted) {
      res.status(504).json({ error: "AI Trainer timed out. Your answers are still available.", presetAvailable: true });
    } else {
      res.status(502).json({ error: "AI Trainer could not continue. Please retry.", presetAvailable: true });
    }
  }
});
