export const programs = [
  {
    slug: "batsman-strength",
    name: "Batsman Strength Training",
    goal: "Batting power",
    description: "For batters who want to transfer more force through the bat.",
    focus: "Build the strength behind a powerful shot and work on transferring force through contact.",
    outcomes: "Bat speed and power transfer through the shot.",
  },
  {
    slug: "batsman-speed-agility",
    name: "Batsman Speed & Agility",
    goal: "Speed between wickets",
    description: "For batters working on their first step, turns and running between wickets.",
    focus: "Focus on acceleration out of the crease and changing direction for a second run.",
    outcomes: "First-step acceleration and quicker changes of direction.",
  },
] as const;

export function getProgramPreview(slug: unknown) {
  return programs.find(program => program.slug === slug);
}
