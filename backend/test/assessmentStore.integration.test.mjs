import assert from "node:assert/strict";
import test from "node:test";
import { once } from "node:events";
import mongoose from "mongoose";

const uri = process.env.CRICKDNA_TEST_MONGODB_URI;
test("signed-in assessment save, duplicate retry and account isolation", { skip: !uri }, async t => {
  assert.match(uri, /^mongodb:\/\/127\.0\.0\.1:\d+\/\?replicaSet=/);
  process.env.MONGODB_URI = uri;
  const { createApp } = await import("../dist/app.js");
  const server = createApp("http://localhost:3000").listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    await mongoose.disconnect();
  });
  const base = `http://127.0.0.1:${server.address().port}/api/`;
  async function request(method, path, body, headers = {}) {
    const response = await fetch(base + path, {
      method, headers: { "Content-Type": "application/json", ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return {
      status: response.status,
      body: response.status === 204 ? undefined : await response.json(),
      cookie: response.headers.get("set-cookie")?.split(";")[0],
    };
  }

  const owner = { email: "player@example.test", password: "J4!cw9Qv" };
  const register = await request("POST", "auth/register", owner);
  assert.equal(register.status, 201);
  const headers = { Cookie: register.cookie, "Idempotency-Key": "fixture-assessment-001" };
  const summary = { role: "Batter", level: "Club", goal: "Batting power", limitation: "No current pain or injury" };
  const save = fields => request("POST", "assessments", { summary, confirmed: true, consent: true, ...fields }, headers);
  assert.equal((await save({ consent: false })).status, 400);
  assert.equal((await save({ summary: { ...summary, limitation: "Current pain, injury or unsure" } })).status, 400);
  const [first, retry] = await Promise.all([save(), save()]);
  assert.equal(first.status, 200);
  assert.equal(retry.status, 200);
  assert.equal(first.body.assessment._id, retry.body.assessment._id);
  assert.equal(first.body.assessment.programSlug, "batsman-strength");
  assert.equal((await save({ summary: { ...summary, role: "Bowler" } })).status, 409);
  const second = await request("POST", "auth/register", { ...owner, email: "other@example.test" });
  assert.equal(second.status, 201);
  assert.equal((await request("GET", "assessments/latest", undefined, { Cookie: second.cookie })).status, 404);
  assert.equal((await request("POST", "auth/logout", {}, headers)).status, 204);
  assert.equal((await request("GET", "assessments/latest", undefined, headers)).status, 401);
  const login = await request("POST", "auth/login", owner);
  assert.equal(login.status, 200);
  const latest = await request("GET", "assessments/latest", undefined, { Cookie: login.cookie });
  assert.equal(latest.body.assessment._id, first.body.assessment._id);
});
