import { Router } from "express";
import { requireUser } from "./auth.js";
import { AuthWindow } from "./authWindow.js";
import { Profile } from "./profile.js";
import { programs } from "./programs.js";
import { trainerInstructions } from "./trainerInstructions.js";
import { User } from "./user.js";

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
const questionKeys = Object.keys(questions) as Question[];
const opening = "Tell me about your cricket. What are you working on right now, or what's been holding your performance back?";
const pause = "Training is paused. Speak to an appropriate health professional before continuing.";

function parseAnswers(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const answers = Object.entries(value) as [string, unknown][];
  if (answers.some(([key, answer]) =>
    !["opening", ...questionKeys].includes(key) || typeof answer !== "string" ||
    !answer.trim() || answer.length > 600
  )) return null;
  return Object.fromEntries(answers) as Partial<Record<Question | "opening", string>>;
}

export const memberTrainer = Router();

memberTrainer.post("/", requireUser, async (req, res) => {
  const userId = res.locals.user.id;
  if (!await User.exists({ _id: userId, trainingAccessUntil: { $gt: new Date() } })) {
    res.status(403).json({ error: "An active training subscription is required." });
    return;
  }
  const answers = parseAnswers(req.body?.answers);
  if (!answers || (Object.keys(answers).length > 0 && !answers.opening) ||
      (answers.readiness && !["ready", "pause"].includes(answers.readiness)) ||
      (answers.role && !["Batter", "Bowler", "Wicketkeeper", "All-rounder"].includes(answers.role))) {
    res.status(400).json({ error: "Invalid trainer answers." });
    return;
  }
  const ask = (key: Question) => res.json({ action: "ask", key, question: questions[key] });
  if (!answers.opening) {
    res.json({ action: "ask", key: "opening", question: opening });
    return;
  }
  if (!answers.readiness) {
    ask("readiness");
    return;
  }
  if (answers.readiness === "pause") {
    res.json({ action: "pause", message: pause });
    return;
  }

  const apiKey = process.env.GROQ_API_KEY?.trim();
  const model = process.env.GROQ_TRAINER_MODEL?.trim();
  if (!apiKey || !model) {
    res.status(503).json({ error: "AI Trainer is temporarily unavailable. Your current answers are still in this tab." });
    return;
  }
  const profile = await Profile.findOne({ userId }).select("role level battingOrder").lean();
  const missing = questionKeys.filter(key => !answers[key] &&
    !(key === "role" && profile?.role) &&
    !(key === "experience" && profile?.level) &&
    !(key === "battingOrder" && profile?.battingOrder));
  const day = Math.floor(Date.now() / 86_400_000);
  const usage = await AuthWindow.findOneAndUpdate(
    { _id: `trainer:${day}:${userId}` },
    { $inc: { hits: 1 }, $setOnInsert: { expiresAt: new Date((day + 1) * 86_400_000) } },
    { upsert: true, returnDocument: "after" }
  );
  if (usage.hits > 30) {
    res.status(429).json({ error: "Daily AI Trainer limit reached. Try again tomorrow." });
    return;
  }

  try {
    const reply = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        model,
        temperature: 0.1,
        max_completion_tokens: 100,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: trainerInstructions },
          {
            role: "user",
            content: JSON.stringify({
              profile: { role: profile?.role, level: profile?.level, battingOrder: profile?.battingOrder },
              answers, available_questions: missing,
              selected_program: programs.find(program => program.slug === req.body?.program)?.slug,
              programs: programs.map(({ slug, goal }) => ({ slug, goal })),
            }),
          },
        ],
      }),
    });
    if (!reply.ok) throw new Error();
    const result = JSON.parse((await reply.json()).choices?.[0]?.message?.content ?? "{}");
    if (result.action === "ask" && missing.includes(result.question)) {
      ask(result.question);
      return;
    }
    if (result.action === "pause") {
      res.json({ action: "pause", message: pause });
      return;
    }
    if (result.action === "recommend") {
      const role = String(profile?.role ?? answers.role ?? "").trim().toLowerCase();
      if (!role) {
        ask("role");
        return;
      }
      const program = programs.find(item => item.slug === result.program);
      const requiredContext = missing.find(key => key === "equipment" || key === "space" || key === "availability");
      if (role === "batter" && program && requiredContext) {
        ask(requiredContext);
        return;
      }
      if (role === "batter" && program) {
        res.json({
          action: "recommend",
          program: { slug: program.slug, name: program.name },
          message: program.focus,
        });
        return;
      }
      if (role === "batter") throw new Error();
    } else if (result.action !== "no-match") {
      throw new Error();
    }
    res.json({ action: "no-match", message: "There isn’t a suitable match in the current batting catalog." });
  } catch {
    res.status(502).json({ error: "AI Trainer could not continue. Please retry." });
  }
});
