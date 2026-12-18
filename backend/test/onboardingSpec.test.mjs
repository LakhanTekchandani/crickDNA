import assert from "node:assert/strict";
import test from "node:test";
import { onboardingSteps, safetyResolved, validateAnswers } from "../dist/onboardingSpec.js";
import { readinessAnswers, readinessSafe } from "../dist/playerTraining.js";
import { eligibleExercises, reviewedWorkoutPolicies, validateWorkout } from "../dist/workoutPolicy.js";

const profile = {
  age: 23, heightCm: 175, weightKg: 65, cricketRole: "Batsman",
  battingHand: "Right", battingPosition: "Top order (1–3)", bowlingType: "Fast",
  playingLevel: "Club", playingExperienceYears: 1.5, seasonStatus: "In-season",
  fitnessLevel: "Moderate", trainingExperience: "Beginner", recentActivity: "Regular",
  currentPain: "No", currentInjury: "No", pastInjury: "No", limitations: "None",
  medicalRestriction: "No known restriction", healthConsent: true, primaryGoal: "Strength",
  secondaryGoals: ["Power"], equipmentAccess: ["Resistance bands"], trainingDaysPerWeek: 2,
  availableDays: ["Mon", "Fri"], sessionMinutes: 30, trainingLocation: "Gym",
  upcomingMatches: ["2026-12-22"],
};

const readiness = {
  currentPain: "No", currentInjury: "No change or new injury", fatigue: "Low",
  recovery: "Recovered", recentLoad: "Light", sessionMinutes: 30, equipmentAccess: ["Resistance bands"],
};

test("roles, conditional values, review, age and cross-field validation", () => {
  for (const role of ["Batsman", "Bowler", "Wicketkeeper", "All-rounder"]) {
    const result = validateAnswers({ ...profile, cricketRole: role }, onboardingSteps.length);
    assert.deepEqual(result.errors, {});
    assert.equal("battingHand" in result.answers, role !== "Bowler");
    assert.equal("battingPosition" in result.answers, role !== "Bowler");
    assert.equal("bowlingType" in result.answers, ["Bowler", "All-rounder"].includes(role));
  }
  assert.equal(Object.keys(validateAnswers({ ...profile, age: 17 }, 4).answers).length, 0);
  const missingRole = validateAnswers({ ...profile, cricketRole: undefined }, 4);
  assert.ok(missingRole.errors.cricketRole);
  const bad = validateAnswers({
    ...profile, age: 21.5, heightCm: 0, weightKg: 998, playingExperienceYears: 45,
    secondaryGoals: ["Strength"], equipmentAccess: ["None/bodyweight", "Resistance bands"],
    trainingDaysPerWeek: 1, upcomingMatches: ["2026-02-30"],
  }, 4);
  for (const key of ["age", "heightCm", "playingExperienceYears", "secondaryGoals", "equipmentAccess", "availableDays", "upcomingMatches"]) assert.ok(bad.errors[key]);
  assert.deepEqual(bad.warnings, ["weightKg"]);
  assert.deepEqual(validateAnswers({ ...profile, upcomingMatches: "Not sure", playingExperienceYears: "Not sure", trainingDaysPerWeek: "Not sure" }, 4).errors, {});
});

test("screening and readiness gates fail closed", () => {
  assert.equal(safetyResolved(profile), true);
  for (const fields of [{ healthConsent: false }, { currentPain: "Yes" }, { currentInjury: "Unsure" }, { pastInjury: "Prefer not to answer" }, { medicalRestriction: "Clinician advised restriction" }]) {
    assert.equal(safetyResolved({ ...profile, ...fields }), false);
  }
  assert.equal(readinessAnswers({ ...readiness, recovery: undefined }), null);
  assert.equal(readinessAnswers({ ...readiness, equipmentAccess: ["None/bodyweight", "Cones"] }), null);
  assert.equal(readinessSafe(readiness), true);
  assert.equal(readinessSafe({ ...readiness, currentPain: "Yes" }), false);
  assert.equal(readinessSafe({ ...readiness, currentInjury: "New or changed injury" }), false);
});

test("workout choices vary within a reviewed fixture and reject unsafe or unapproved selections", () => {
  // The fixture is synthetic. Production policies remain empty until content review.
  assert.equal(reviewedWorkoutPolicies.length, 0);
  const policy = { programSlug: "batsman-strength", reviewVersion: "test", maxTotalSets: 4,
    maxSessionMinutes: 30, minHoursSinceWorkout: 24, allowedFatigue: [], allowedRecovery: [], allowedRecentLoad: [],
    exercises: [{ exerciseId: "batsman-strength-pallof-press", technique: "Synthetic test technique",
      equipment: ["Resistance bands"], allowedTrainingExperience: ["Beginner"], sets: [1, 2], reps: [4, 8],
      restSeconds: [45, 90], durationMinutes: [2, 8], intensity: ["Light"] }],
  };
  const eligible = eligibleExercises(policy, profile, readiness);
  assert.equal(eligible.length, 1);
  assert.equal(eligibleExercises(policy, { ...profile, cricketRole: "Bowler" }, readiness).length, 0);
  assert.equal(eligibleExercises(policy, profile, { ...readiness, equipmentAccess: ["None/bodyweight"] }).length, 0);
  const step = { exerciseId: eligible[0].exerciseId, sets: 1, reps: 4, restSeconds: 60, durationMinutes: 5, intensity: "Light" };
  assert.equal(validateWorkout({ steps: [step] }, eligible, policy, 20)[0].reps, 4);
  assert.equal(validateWorkout({ steps: [{ ...step, reps: 7 }] }, eligible, policy, 20)[0].reps, 7);
  for (const variant of [{ exerciseId: "made-up" }, { sets: 5 }, { intensity: "Maximal" }, { restSeconds: -1 }]) {
    assert.equal(validateWorkout({ steps: [{ ...step, ...variant }] }, eligible, policy, 20), null);
  }
  assert.equal(validateWorkout({ steps: [step] }, [], policy, 20), null);
  assert.equal(validateWorkout({ steps: [step] }, eligible, policy, 4), null);
});
