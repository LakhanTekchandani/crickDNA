import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { once } from "node:events";
import mongoose from "mongoose";

const uri = process.env.CRICKDNA_TEST_MONGODB_URI;
test("registration, profile and Training API with disposable MongoDB", { skip: !uri }, async t => {
  assert.match(uri, /^mongodb:\/\/127\.0\.0\.1:\d+\/\?replicaSet=/);
  Object.assign(process.env, {
    MONGODB_URI: uri,
    RESEND_API_KEY: "fixture",
    CRICKDNA_EMAIL_FROM: "training@example.test",
    CRICKDNA_TERMS_URL: "https://example.test/terms",
    CRICKDNA_PRIVACY_URL: "https://example.test/privacy",
  });
  const { createApp } = await import("../dist/app.js");
  const { User } = await import("../dist/user.js");
  const { AuthWindow } = await import("../dist/authWindow.js");
  const { HealthScreening, ReadinessCheck, WorkoutSession } = await import("../dist/playerRecords.js");
  const { programs } = await import("../dist/programs.js");
  const server = createApp("http://localhost:3000").listen(0, "127.0.0.1");
  await once(server, "listening");
  const mail = [];
  const originalFetch = globalThis.fetch;
  const compromised = createHash("sha1").update("known breached fixture password").digest("hex").toUpperCase();
  globalThis.fetch = async (url, options) => {
    if (String(url) === "https://api.resend.com/emails") {
      const body = JSON.parse(options.body);
      mail.push(new URLSearchParams(new URL(body.text.split("\n")[2]).hash.slice(1)).get("token"));
      return Response.json({});
    }
    if (String(url).startsWith("https://api.pwnedpasswords.com/range/")) {
      return new Response(String(url).endsWith(compromised.slice(0, 5)) ? compromised.slice(5) + ":9" : "");
    }
    throw Error("Unexpected outbound request");
  };
  t.after(async () => {
    globalThis.fetch = originalFetch;
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    await mongoose.disconnect();
  });

  async function request(method, path, body, cookie) {
    const res = await originalFetch(`http://127.0.0.1:${server.address().port}/api/${path}`, {
      method,
      headers: { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return {
      status: res.status,
      body: res.status === 204 ? undefined : await res.json(),
      cookie: res.headers.get("set-cookie")?.split(";")[0],
    };
  }

  const registration = {
    fullName: "Test Player", email: "Fixture@Example.test", password: "P8!jG4kx",
    termsAccepted: true, privacyAcknowledged: true,
  };
  const register = fields => request("POST", "auth/register", { ...registration, ...fields });
  assert.equal((await register({ email: "invalid" })).status, 400);
  assert.equal((await register({ termsAccepted: false })).status, 400);
  assert.match((await register({ password: "short7!" })).body.error, /8 to 256 characters/);
  assert.equal((await register({ password: "known breached fixture password" })).status, 400);
  const [first, duplicate] = await Promise.all([register(), register()]);
  assert.equal(first.status, 202);
  assert.deepEqual(first, duplicate);
  assert.equal(mail.length, 1);
  const findUser = { email: registration.email.toLowerCase() };
  assert.equal(await User.countDocuments(findUser), 1);
  const login = (password = registration.password) => request("POST", "auth/login", { email: registration.email, password });
  const unverified = await login();
  assert.equal((await request("GET", "profile/draft", undefined, unverified.cookie)).status, 403);
  const verify = token => request("POST", "auth/verify-email", { token });
  await User.updateOne(findUser, { verifyExpiresAt: new Date(0), verifySentAt: new Date(0) });
  assert.equal((await verify(mail[0])).status, 400);
  assert.equal((await request("POST", "auth/resend-verification", { email: registration.email })).status, 202);
  assert.equal(mail.length, 2);
  const verified = await verify(mail[1]);
  assert.equal(verified.status, 200);
  assert.equal((await verify(mail[1])).status, 400);
  const cookie = verified.cookie;
  assert.equal((await request("GET", "auth/me", undefined, cookie)).body.user.verified, true);
  assert.equal((await request("POST", "auth/forgot-password", { email: registration.email })).status, 202);
  const newPassword = "B3&zR7hs";
  const reset = (password = newPassword) => request("POST", "auth/reset-password", { token: mail.at(-1), password });
  assert.match((await reset("short7!")).body.error, /8 to 256 characters/);
  assert.equal((await reset()).status, 204);
  assert.equal((await reset()).status, 400);
  assert.equal((await request("GET", "auth/me", undefined, cookie)).status, 401);
  // Reset the fixture's rate counter after the account-lifecycle checks.
  await AuthWindow.deleteMany({});
  assert.equal((await login()).status, 401);
  const session = await login(newPassword);
  assert.equal(session.status, 200);
  const owner = session.body.user.id;
  process.env.CRICKDNA_COMPLIMENTARY_MEMBER_ID = owner;
  const asPlayer = (method, path, body) => request(method, path, body, session.cookie);
  const summary = { role: "Batter", level: "Club", goal: "Batting power", limitation: "No current pain or injury" };
  const saveAssessment = async (values = {}, key = "fixture-assessment-001", sendCookie = session.cookie) => {
    const response = await originalFetch(`http://127.0.0.1:${server.address().port}/api/assessments`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: sendCookie, "Idempotency-Key": key },
      body: JSON.stringify({ summary, consent: true, confirmed: true, ...values }),
    });
    return { status: response.status, body: await response.json() };
  };
  assert.equal((await saveAssessment({ consent: false })).status, 400);
  assert.equal((await saveAssessment({ summary: { ...summary, limitation: "Current pain, injury or unsure" } })).status, 400);
  const savedAssessments = await Promise.all([saveAssessment(), saveAssessment()]);
  assert.equal(savedAssessments[0].status, 200);
  assert.equal(savedAssessments[0].body.assessment._id, savedAssessments[1].body.assessment._id);
  assert.equal(savedAssessments[0].body.assessment.programSlug, "batsman-strength");
  assert.equal((await saveAssessment({ summary: { ...summary, role: "Bowler" } })).status, 409);
  const unmatched = await saveAssessment({ summary: { ...summary, role: "Bowler" } }, "fixture-assessment-002");
  assert.equal(unmatched.body.assessment.status, "unmatched");
  assert.equal(unmatched.body.assessment.programSlug, undefined);
  assert.equal((await asPlayer("GET", "assessments/latest")).body.assessment._id, unmatched.body.assessment._id);
  assert.equal((await request("GET", "assessments/latest")).status, 401);
  const secondEmail = "second@example.test";
  assert.equal((await register({ email: secondEmail })).status, 202);
  const secondPlayer = await verify(mail.at(-1));
  assert.equal(secondPlayer.status, 200);
  assert.equal((await request("GET", "assessments/latest", undefined, secondPlayer.cookie)).status, 404);
  assert.equal((await request("POST", "auth/logout", {}, secondPlayer.cookie)).status, 204);
  assert.equal((await request("GET", "assessments/latest", undefined, secondPlayer.cookie)).status, 401);
  const profile = {
    age: 20, cricketRole: "Batsman", battingHand: "Right", battingPosition: "Middle order (4–7)",
    playingLevel: "Club", playingExperienceYears: 3, seasonStatus: "In-season",
    fitnessLevel: "Moderate", trainingExperience: "Beginner", recentActivity: "Regular",
    currentPain: "No", currentInjury: "No", pastInjury: "No", limitations: "None",
    medicalRestriction: "No known restriction", healthConsent: true,
    primaryGoal: "Strength", equipmentAccess: ["None/bodyweight"], trainingDaysPerWeek: 3,
    sessionMinutes: 30, trainingLocation: "Home",
  };
  const draft = (answers, revision) => asPlayer("PATCH", "profile/draft", { answers, revision, step: 2 });
  assert.equal((await draft({ ...profile, age: 16 }, 0)).status, 400);
  assert.equal((await draft(profile, 0)).body.revision, 1);
  assert.equal((await draft(profile, 0)).status, 409);
  assert.equal((await asPlayer("GET", "profile/draft")).body.draft.answers.cricketRole, "Batsman");

  const complete = async (answers, revision = 0) =>
    asPlayer("POST", "profile/complete", { answers, revision, confirmed: true });
  assert.equal((await complete({ ...profile, cricketRole: "Bowler", bowlingType: "Fast" }, 1)).status, 200);
  const programSlug = programs[0].slug;
  const enroll = () => asPlayer("POST", "player-training/enrollments", { programSlug });
  assert.equal((await enroll()).status, 409);
  assert.equal((await complete({ ...profile, healthConsent: false })).status, 200);
  assert.equal((await enroll()).status, 200);
  const readiness = {
    currentPain: "No", currentInjury: "No change or new injury", fatigue: "Low", recovery: "Recovered",
    recentLoad: "Light", sessionMinutes: 30, equipmentAccess: ["None/bodyweight"],
  };
  const check = fields => asPlayer("POST", "player-training/readiness", { ...readiness, ...fields });
  assert.equal((await check()).status, 409);
  assert.equal((await complete(profile)).status, 200);
  assert.equal((await check({ currentPain: "Yes" })).status, 409);
  assert.equal((await check({ currentPain: "Unsure" })).status, 409);
  const current = await check();
  assert.equal(current.status, 201);
  const readinessId = current.body.readinessId;
  const generate = () => asPlayer("POST", "player-training/workouts", { readinessId, programSlug });
  assert.match((await generate()).body.error, /pending review/);
  const workout = await WorkoutSession.create({
    userId: owner, readinessId, programSlug, active: true, plan: { steps: [{ exerciseId: "fixture-only" }], reviewVersion: "test" },
  });
  const activePath = `player-training/workouts/active?program=${programSlug}`;
  const progress = values => asPlayer("PATCH", `player-training/workouts/${workout.id}/progress`, values);
  assert.equal((await generate()).body.workout._id, workout.id);
  assert.equal((await asPlayer("GET", activePath)).body.canContinue, true);
  assert.equal((await progress({ completedSteps: 1 })).status, 409);
  assert.ok((await progress({ completedSteps: 0 })).body.workout.startedAt);
  assert.deepEqual((await progress({ completedSteps: 1 })).body.workout.completedExerciseIds, ["fixture-only"]);
  assert.deepEqual((await progress({ completedSteps: 1 })).body.workout.completedExerciseIds, ["fixture-only"]);
  assert.deepEqual((await asPlayer("GET", activePath)).body.workout.completedExerciseIds, ["fixture-only"]);
  await ReadinessCheck.updateOne({ _id: readinessId }, { expiresAt: new Date(0) });
  assert.equal((await asPlayer("GET", activePath)).body.canContinue, false);
  assert.equal((await progress({ completedSteps: 1 })).status, 409);
  const feedback = { difficulty: "About right", fatigue: "Low", discomfort: "No", stopped: false, completedExerciseIds: ["fixture-only"] };
  assert.equal((await request("GET", "player-training/workouts")).status, 401);
  assert.equal((await asPlayer("POST", `player-training/workouts/${workout.id}/complete`, feedback)).status, 200);
  assert.equal((await asPlayer("GET", activePath)).body.workout, null);
  assert.equal((await complete({ ...profile, playingLevel: "District" })).status, 200);
  assert.equal((await asPlayer("GET", "player-training/workouts")).body.workouts.length, 1);
  assert.equal((await asPlayer("POST", "profile/withdraw-health-consent", {})).status, 200);
  assert.equal((await check()).status, 409);
  assert.deepEqual((await HealthScreening.findOne({ userId: owner })).answers, { healthConsent: false });
  assert.equal((await asPlayer("DELETE", "player-training/account", { confirmed: true, password: "wrong" })).status, 401);
  assert.equal((await asPlayer("DELETE", "player-training/account", { confirmed: true, password: newPassword })).status, 204);
  assert.equal(await WorkoutSession.countDocuments({ userId: owner }), 0);
  assert.equal((await asPlayer("GET", "auth/me")).status, 401);
});
