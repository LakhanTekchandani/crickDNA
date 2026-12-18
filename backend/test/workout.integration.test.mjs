import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import mongoose from "mongoose";

const uri = process.env.CRICKDNA_TEST_MONGODB_URI;
test("member starter sessions enforce checks, save checkpoints and accept feedback once", { skip: !uri }, async t => {
  assert.match(uri, /^mongodb:\/\/127\.0\.0\.1:\d+\/\?replicaSet=/);
  process.env.MONGODB_URI = uri;
  process.env.GROQ_API_KEY = "fixture";
  const { createApp } = await import("../dist/app.js");
  const { User } = await import("../dist/user.js");
  const { Profile } = await import("../dist/profile.js");
  const { HealthScreening, ReadinessCheck } = await import("../dist/playerRecords.js");
  const { reviewedWorkoutPolicies } = await import("../dist/workoutPolicy.js");
  const { starterSequence } = await import("../dist/starterSessions.js");
  const server = createApp("http://localhost:3000").listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    server.close();
    await mongoose.disconnect();
  });
  const local = fetch;
  const base = `http://127.0.0.1:${server.address().port}/api/`;
  const registration = await local(base + "auth/register", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "starter@example.test", password: "fixture123" }),
  });
  const cookie = registration.headers.get("set-cookie").split(";")[0];
  const userId = (await registration.json()).user.id;
  const request = async (method, path, body) => {
    const response = await local(base + "player-training/" + path, {
      method, headers: { cookie, "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    return { status: response.status, ...await response.json() };
  };
  const strength = "batsman-strength";
  assert.equal((await request("POST", "enrollments", { programSlug: strength })).status, 403);
  await User.updateOne({ _id: userId }, { emailVerifiedAt: new Date() });
  assert.equal((await request("POST", "enrollments", { programSlug: strength })).status, 403);
  await User.updateOne({ _id: userId }, { trainingAccessUntil: new Date(Date.now() + 3600000) });
  await Profile.create({ userId, role: "Batter", level: "Club", completedAt: new Date(),
    confirmedAgeAt: new Date(), details: { cricketRole: "Batsman", age: 24 } });
  await HealthScreening.create({ userId, checkedAt: new Date(), answers: {
    healthConsent: true, currentPain: "No", currentInjury: "No", pastInjury: "No",
    limitations: "None", medicalRestriction: "No known restriction", trainingExperience: "Beginner",
  } });
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "https://api.groq.com/openai/v1/chat/completions");
    const payload = JSON.parse(JSON.parse(options.body).messages[1].content);
    const steps = payload.reviewedExercises.map(item => ({
      exerciseId: item.exerciseId, sets: 1, reps: 2, intensity: "Easy",
      durationMinutes: 1, restSeconds: item.minimumRest,
    }));
    return Response.json({ choices: [{ message: { content: JSON.stringify({ steps }) } }] });
  });
  for (const programSlug of [strength, "batsman-speed-agility"]) {
    const ready = { programSlug, currentPain: "No", currentInjury: "No change or new injury",
      fatigue: "Low", recovery: "Recovered", recentLoad: "Light", sessionMinutes: 30,
      clearSpace: true, equipmentAccess: ["None/bodyweight"] };
    assert.equal((await request("POST", "enrollments", { programSlug })).status, 200);
    assert.equal((await request("POST", "readiness", { ...ready, clearSpace: false })).status, 409);
    const { readinessId } = await request("POST", "readiness", ready);
    const generate = consent => request("POST", "workouts", { readinessId, programSlug, personalizationConsent: consent });
    assert.equal((await generate(true)).status, 409);
    reviewedWorkoutPolicies.push({
      programSlug, reviewVersion: "fixture", maxTotalSets: 6, maxSessionMinutes: 30, minHoursSinceWorkout: 0,
      allowedFatigue: ["Low"], allowedRecovery: ["Recovered"], allowedRecentLoad: ["Light"],
      exercises: starterSequence(programSlug, ready).map(step => ({
        exerciseId: step.exerciseId, technique: step.technique, equipment: [], allowedTrainingExperience: ["Beginner"],
        sets: [1, 1], reps: [1, 3], durationMinutes: [1, 2], restSeconds: [0, 90], intensity: ["Easy"],
      })),
    });
    assert.equal((await generate(false)).status, 400);
    const { workout } = await generate(true);
    assert.equal((await generate(true)).workout._id, workout._id);
    const path = "workouts/" + workout._id;
    const advance = completedSteps => request("PATCH", path + "/progress", { completedSteps });
    assert.equal((await advance(2)).status, 409);
    const stopped = programSlug !== strength;
    const count = stopped ? 1 : 6;
    for (let i = 0; i <= count; i++) assert.equal((await advance(i)).status, 200);
    const current = await request("GET", "workouts/active?program=" + programSlug);
    assert.equal(current.workout.completedExerciseIds.length, count);
    if (stopped) {
      await ReadinessCheck.updateOne({ _id: readinessId }, { expiresAt: new Date(0) });
      assert.equal((await advance(2)).status, 409);
      assert.equal((await request("PATCH", path + "/progress", { stop: true })).status, 200);
    }
    const save = () => request("POST", path + "/complete", {
      stopped, completedExerciseIds: current.workout.completedExerciseIds,
      difficulty: "Easy", fatigue: "Low", discomfort: "No",
    });
    assert.equal((await save()).status, 200);
    assert.equal((await save()).status, 200);
    assert.equal((await request("GET", "workouts/active?program=" + programSlug)).workout, null);
  }
  assert.equal((await request("GET", "workouts")).workouts.length, 2);
});
