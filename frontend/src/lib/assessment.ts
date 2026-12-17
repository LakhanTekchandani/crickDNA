import { programs } from "./training";

export const opening = "Tell me about your cricket. What are you working on right now, or what’s been holding your performance back?";
const roles = ["Batter", "Bowler", "Wicketkeeper", "All-rounder"];
const levels = ["Beginner", "Club", "District", "State or higher"];
const goals = [...programs.map(p => p.goal), "Another priority"];
const pain = ["No current pain or injury", "Past injury, fully recovered", "Current pain, injury or unsure"];
export type Answers = string[];
export type AssessmentHints = { role?: string; level?: string; goal?: string };

export function readAssessmentHints(value: unknown): AssessmentHints | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const fields = { role: roles, level: levels, goal: goals };
  const entries = Object.entries(value);
  if (entries.some(([key, option]) => !Object.hasOwn(fields, key) ||
    typeof option !== "string" || !fields[key as keyof typeof fields].includes(option))) return undefined;
  return Object.fromEntries(entries);
}

function inferRole(text: string) {
  if (/\ball[- ]?rounder\b/i.test(text)) return roles[3];
  if (/\b(wicket[- ]?keeper|keeper)\b/i.test(text)) return roles[2];
  if (/\bbowler\b/i.test(text)) return roles[1];
  if (/\b(batter|batsman|opener)\b/i.test(text)) return roles[0];
}

function inferLevel(text: string) {
  return levels.slice(0, 3).find(level => new RegExp("\\b" + level + "\\b", "i").test(text));
}

function inferGoal(text: string) {
  const strength = /\b(power|powerful|hit harder|strength)\b/i.test(text);
  const speed = /\b(between (the )?wickets|first step|footwork|agility)\b/i.test(text);
  if (strength !== speed) return programs[strength ? 0 : 1].goal;
}

export function evaluate(answers: Answers, hints?: AssessmentHints) {
  const history: { question: string; answer: string }[] = [];
  let question = opening;
  let choices: string[] = [];
  let index = 0;
  function ask(prompt: string, options: string[] = []) {
    const value = answers[index++];
    if (!value || (options.length && !options.includes(value))) {
      question = prompt;
      choices = options;
      return "";
    }
    history.push({ question: prompt, answer: value });
    return value;
  }

  const intro = ask(opening);
  const limitation = intro && ask("Thanks for sharing that. Do you have pain or an injury affecting training today?", pain);
  const paused = limitation === pain[2];
  let role = "", level = "", goal = "", confirmed = "";
  if (limitation && !paused) {
    role = inferRole(intro) || hints?.role || ask("Which cricket role best describes you?", roles);
    if (role) level = inferLevel(intro) || hints?.level || ask("What level are you playing at?", levels);
    if (level) goal = inferGoal(intro) || hints?.goal || ask(
      role === "Batter" ? "What do you want to improve as a batter?" :
        `As a ${role.toLowerCase()}, is your priority batting power, speed between wickets or something else?`, goals);
    if (goal) confirmed = ask(`I understood your role as ${role}, your level as ${level}, and your priority as ${goal.toLowerCase()}. Is that right?`, ["Yes, that’s right", "Let me start again"]);
  }
  const program = confirmed === "Yes, that’s right" && role === "Batter" ? programs.find(p => p.goal === goal) : undefined;
  return { question, choices, history, intro, role, level, goal, limitation, paused, confirmed, program };
}
