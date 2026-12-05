import { Router } from "express";
import { battingOrders } from "./profile.js";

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

const strength = [
  { name: "Progressive Light Jog / Shuttle Jog", category: "Warm-up", difficulty: "Easy" },
  { name: "Dynamic Leg Swings", category: "Warm-up", difficulty: "Easy" },
  { name: "Walking Lunge with Rotation", category: "Warm-up", difficulty: "Medium" },
  { name: "World's Greatest Stretch", category: "Warm-up", difficulty: "Medium" },
  { name: "Lateral Shuffle / Carioca", category: "Warm-up", difficulty: "Medium" },
  { name: "Band Resisted Shoulder Rotations", category: "Warm-up", difficulty: "Easy" },
  { name: "Low Intensity Rotational Medicine Ball Throw", category: "Warm-up", difficulty: "Hard" },
  { name: "Acceleration Starts (10–15 m)", category: "Warm-up", difficulty: "Medium" },
  { name: "Back Squat", category: "Main workout", difficulty: "Medium" },
  { name: "Front Squat", category: "Main workout", difficulty: "Medium" },
  { name: "Overhead Squat", category: "Main workout", difficulty: "Hard" },
  { name: "Romanian Deadlift", category: "Main workout", difficulty: "Medium" },
  { name: "Deadlift", category: "Main workout", difficulty: "Hard" },
  { name: "Split Squat", category: "Main workout", difficulty: "Medium" },
  { name: "Walking Lunges", category: "Main workout", difficulty: "Easy" },
  { name: "Bench Press", category: "Main workout", difficulty: "Medium" },
  { name: "Pull Up", category: "Main workout", difficulty: "Medium" },
  { name: "Push Press", category: "Main workout", difficulty: "Hard" },
  { name: "Power Clean", category: "Main workout", difficulty: "Hard" },
  { name: "Hang Clean", category: "Main workout", difficulty: "Hard" },
  { name: "Medicine Ball Rotational Throw", category: "Main workout", difficulty: "Medium" },
  { name: "Pallof Press", category: "Main workout", difficulty: "Easy" },
  { name: "Side Plank", category: "Main workout", difficulty: "Easy" },
  { name: "Hamstring Stretch", category: "Cool-down", difficulty: "Easy" },
  { name: "Hip Flexor Stretch", category: "Cool-down", difficulty: "Easy" },
  { name: "Quadriceps Stretch", category: "Cool-down", difficulty: "Easy" },
  { name: "Calf Stretch", category: "Cool-down", difficulty: "Easy" },
  { name: "Glute Stretch", category: "Cool-down", difficulty: "Easy" },
  { name: "Thoracic Rotation Stretch", category: "Cool-down", difficulty: "Medium" },
  { name: "Shoulder Stretch", category: "Cool-down", difficulty: "Easy" },
  { name: "Child's Pose", category: "Cool-down", difficulty: "Easy" },
  { name: "Cat Camel", category: "Cool-down", difficulty: "Easy" },
  { name: "Deep Breathing Recovery", category: "Cool-down", difficulty: "Easy" },
];

const speed = [
  { name: "Dynamic Leg Swings (Forward & Lateral)", category: "Warm-up", difficulty: "Easy" },
  { name: "Walking Knee Hugs", category: "Warm-up", difficulty: "Easy" },
  { name: "Walking Quad Stretch with Reach", category: "Warm-up", difficulty: "Easy" },
  { name: "Lateral Lunge with Reach", category: "Warm-up", difficulty: "Easy" },
  { name: "Inchworm to Push-Up Walkout", category: "Warm-up", difficulty: "Medium" },
  { name: "World's Greatest Stretch", category: "Warm-up", difficulty: "Medium" },
  { name: "High Knees (March to Run Progression)", category: "Warm-up", difficulty: "Easy" },
  { name: "Butt Kicks", category: "Warm-up", difficulty: "Easy" },
  { name: "A-Skip", category: "Warm-up", difficulty: "Medium" },
  { name: "B-Skip", category: "Warm-up", difficulty: "Medium" },
  { name: "Carioca (Lateral Cross-Over Run)", category: "Warm-up", difficulty: "Medium" },
  { name: "Lateral Shuffle", category: "Warm-up", difficulty: "Easy" },
  { name: "Backward Jog", category: "Warm-up", difficulty: "Easy" },
  { name: "Straight-Leg Bounding", category: "Warm-up", difficulty: "Medium" },
  { name: "Ankle Hops (Pogo Jumps)", category: "Warm-up", difficulty: "Easy" },
  { name: "Build-Up Strides (Progressive Effort)", category: "Warm-up", difficulty: "Medium" },
  { name: "Dynamic Hip Openers (Fire Hydrants)", category: "Warm-up", difficulty: "Easy" },
  { name: "Standing Ankle Mobility Drill", category: "Warm-up", difficulty: "Easy" },
  { name: "Falling Start Acceleration Drill", category: "Main workout", difficulty: "Medium" },
  { name: "3-Point Sprint Start", category: "Main workout", difficulty: "Medium" },
  { name: "Band-Resisted Acceleration Sprint", category: "Main workout", difficulty: "Hard" },
  { name: "Sled Push Sprint", category: "Main workout", difficulty: "Hard" },
  { name: "Single-Run Sprint (Wicket-to-Wicket, 17.68m)", category: "Main workout", difficulty: "Medium" },
  { name: "2-Run Sprint Drill (Turn and Sprint)", category: "Main workout", difficulty: "Medium" },
  { name: "3-Run Sprint with Bat-Down Turn", category: "Main workout", difficulty: "Hard" },
  { name: "Reactive Ball-Drop Sprint Start", category: "Main workout", difficulty: "Hard" },
  { name: "Crease-to-Crease Dive/Turn Drill", category: "Main workout", difficulty: "Medium" },
  { name: "Reactive Sprint on Visual Cue", category: "Main workout", difficulty: "Hard" },
  { name: "5-10-5 Pro Agility Shuttle", category: "Main workout", difficulty: "Hard" },
  { name: "T-Test Agility Drill", category: "Main workout", difficulty: "Hard" },
  { name: "Mirror Drill (Reactive Agility)", category: "Main workout", difficulty: "Medium" },
  { name: "5-Cone Zig-Zag Agility Run", category: "Main workout", difficulty: "Medium" },
  { name: "4-Cone Box Drill", category: "Main workout", difficulty: "Medium" },
  { name: "L-Drill (3-Cone Drill)", category: "Main workout", difficulty: "Hard" },
  { name: "Lateral Shuffle to Sprint", category: "Main workout", difficulty: "Medium" },
  { name: "45-Degree Cut-and-Sprint Drill", category: "Main workout", difficulty: "Hard" },
  { name: "Deceleration Drop-Step Drill", category: "Main workout", difficulty: "Medium" },
  { name: "Countermovement Jump (CMJ)", category: "Main workout", difficulty: "Medium" },
  { name: "Squat Jump", category: "Main workout", difficulty: "Medium" },
  { name: "Standing Broad Jump", category: "Main workout", difficulty: "Medium" },
  { name: "Depth Jump", category: "Main workout", difficulty: "Hard" },
  { name: "Single-Leg Bound", category: "Main workout", difficulty: "Hard" },
  { name: "Lateral Bound (Skater Jump)", category: "Main workout", difficulty: "Medium" },
  { name: "Box Jump", category: "Main workout", difficulty: "Medium" },
  { name: "Repeated Hurdle Hops", category: "Main workout", difficulty: "Hard" },
  { name: "Single-Leg Hop for Distance", category: "Main workout", difficulty: "Hard" },
  { name: "Tuck Jump", category: "Main workout", difficulty: "Medium" },
  { name: "Split Squat Jump", category: "Main workout", difficulty: "Medium" },
  { name: "Rotational Medicine Ball Throw (Standing)", category: "Main workout", difficulty: "Medium" },
  { name: "Rotational Medicine Ball Throw (Split Stance)", category: "Main workout", difficulty: "Medium" },
  { name: "Medicine Ball Side Slam", category: "Main workout", difficulty: "Medium" },
  { name: "Medicine Ball Explosive Chest Pass", category: "Main workout", difficulty: "Easy" },
  { name: "Medicine Ball Overhead Slam", category: "Main workout", difficulty: "Medium" },
  { name: "Rotational Medicine Ball Scoop Toss", category: "Main workout", difficulty: "Medium" },
  { name: "Medicine Ball Shot-Put Throw (Lateral Stance)", category: "Main workout", difficulty: "Medium" },
  { name: "Single-Leg Balance Reach (Y-Balance Pattern)", category: "Main workout", difficulty: "Medium" },
  { name: "Single-Leg Hop and Stick", category: "Main workout", difficulty: "Medium" },
  { name: "Reactive Balance Hold (Unstable Surface)", category: "Main workout", difficulty: "Medium" },
  { name: "Standing Quadriceps Stretch", category: "Cool-down", difficulty: "Easy" },
  { name: "Standing Hamstring Stretch", category: "Cool-down", difficulty: "Easy" },
  { name: "Kneeling Hip Flexor Stretch", category: "Cool-down", difficulty: "Easy" },
  { name: "Figure-4 Glute Stretch", category: "Cool-down", difficulty: "Easy" },
  { name: "Standing Calf Stretch", category: "Cool-down", difficulty: "Easy" },
  { name: "Seated Forward Fold", category: "Cool-down", difficulty: "Easy" },
  { name: "Cross-Body Shoulder Stretch", category: "Cool-down", difficulty: "Easy" },
  { name: "Child's Pose", category: "Cool-down", difficulty: "Easy" },
  { name: "Supine Spinal Twist", category: "Cool-down", difficulty: "Easy" },
  { name: "Standing Adductor (Groin) Stretch", category: "Cool-down", difficulty: "Easy" },
  { name: "Standing IT Band Cross-Leg Stretch", category: "Cool-down", difficulty: "Easy" },
  { name: "Foam Rolling - Quadriceps", category: "Cool-down", difficulty: "Easy" },
  { name: "Foam Rolling - Hamstrings", category: "Cool-down", difficulty: "Easy" },
  { name: "Foam Rolling - Calves", category: "Cool-down", difficulty: "Easy" },
  { name: "Diaphragmatic Recovery Breathing", category: "Cool-down", difficulty: "Easy" },
];

const catalog = programs.map(program => {
  const entries = program.slug === "batsman-strength" ? strength : speed;
  const exercises = entries.map(({ name, category, difficulty }) => ({
    id: program.slug + "-" + name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, ""),
    name, category, difficulty, battingOrders
  }));
  return { ...program, exerciseCount: exercises.length, exercises };
});

export const programRoutes = Router();
programRoutes.get("/", (_req, res) => {
  res.json({ programs: catalog.map(({ exercises, ...summary }) => summary) });
});
programRoutes.get("/:slug", (req, res) => {
  const program = catalog.find(item => item.slug === req.params.slug);
  if (!program) {
    res.status(404).json({ error: "Program not found" });
    return;
  }
  res.json({ program });
});
programRoutes.get("/:slug/exercises", (req, res) => {
  const program = catalog.find(item => item.slug === req.params.slug);
  if (!program) {
    res.status(404).json({ error: "Program not found" });
    return;
  }
  const { category, difficulty } = req.query;
  const exercises = program.exercises.filter(item =>
    (category === undefined || item.category === category) &&
    (difficulty === undefined || item.difficulty === difficulty)
  );
  res.json({ exercises });
});
