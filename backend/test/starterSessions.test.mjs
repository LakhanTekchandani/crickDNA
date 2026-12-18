import test from "node:test";
import assert from "node:assert/strict";
import { starterSequence } from "../dist/starterSessions.js";
import { eligibleExercises, validateWorkout } from "../dist/workoutPolicy.js";

const ready = { clearSpace: true, equipmentAccess: ["Resistance bands"] };
const batter = { cricketRole: "Batsman", trainingExperience: "Beginner" };

test("starter selection requires space and both a band and a secure anchor for Pallof", () => {
  const strength = answers => starterSequence("batsman-strength", answers);
  assert.equal(strength(ready)[3].name, "Side Plank");
  assert.equal(strength({ ...ready, secureBand: true })[3].name, "Pallof Press");
  assert.equal(strength({ clearSpace: true, secureBand: true, equipmentAccess: ["None/bodyweight"] })[3].name, "Side Plank");
  assert.deepEqual(starterSequence("batsman-speed-agility", { ...ready, clearSpace: false }), []);
  assert.deepEqual(starterSequence("bowler", ready), []);
});

for (const programSlug of ["batsman-strength", "batsman-speed-agility"]) {
  test(programSlug + " requires ordered phases, reviewed limits and enough time including recovery", () => {
    const sequence = starterSequence(programSlug, ready);
    assert.deepEqual([...new Set(sequence.map(item => item.phase))], ["Warm-up", "Main workout", "Cool-down"]);
    assert.equal(sequence.length, 6);
    const policy = {
      programSlug, maxSessionMinutes: 30, maxTotalSets: 6,
      exercises: sequence.map(step => ({
        exerciseId: step.exerciseId, technique: step.technique, allowedTrainingExperience: ["Beginner"],
        equipment: [], sets: [1, 1], reps: [1, 200], durationMinutes: [1, 5],
        restSeconds: [0, 120], intensity: ["Easy"],
      })),
    };
    const choices = eligibleExercises(policy, batter, ready);
    assert.equal(choices.length, 6);
    assert.deepEqual(eligibleExercises(policy, { ...batter, cricketRole: "Bowler" }, ready), []);
    const plan = sequence.map(item => ({
      exerciseId: item.exerciseId, sets: 1, reps: item.maximum, restSeconds: item.restSeconds,
      durationMinutes: 3, intensity: "Easy",
    }));
    const check = (steps, minutes = 30) => validateWorkout({ steps }, choices, policy, minutes);
    assert.equal(check(plan).length, 6);
    assert.equal(check(plan, 18), null);
    assert.equal(check(plan.slice(1)), null);
    assert.equal(check(plan.toReversed()), null);
    assert.equal(check(plan.with(3, { ...plan[3], restSeconds: 0 })), null);
    assert.equal(check(plan.with(3, { ...plan[3], reps: plan[3].reps + 1 })), null);
    assert.equal(check(plan.with(3, { ...plan[3], reps: plan[3].reps - 1 }))[3].reps, plan[3].reps - 1);
  });
}
