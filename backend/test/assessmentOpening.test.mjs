import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import express from "express";
import { assessments } from "../dist/assessments.js";
import { AuthWindow } from "../dist/authWindow.js";
import { User } from "../dist/user.js";

test("AI opening requires an eligible session and consent, minimizes input and validates output", async t => {
  const request = globalThis.fetch;
  const player = { id: "507f1f77bcf86cd799439011", email: "fixture@example.test", accountVersion: 1, emailVerifiedAt: new Date() };
  const originalKey = process.env.GROQ_API_KEY;
  process.env.GROQ_API_KEY = "fixture";
  let hits = 1;
  let completion = { role: "Batter", level: "Club", goal: "Batting power" };
  let outbound = 0;
  t.mock.method(User, "findOne", () => ({ select: async () => player }));
  t.mock.method(AuthWindow, "findOneAndUpdate", async () => ({ hits }));
  t.mock.method(globalThis, "fetch", async (_url, options) => {
    outbound++;
    const body = JSON.parse(options.body);
    assert.deepEqual(body.messages[1], { role: "user", content: "I play club cricket and want to hit harder." });
    assert.doesNotMatch(options.body, /fixture@example|507f1f77bcf86cd799439011/);
    if (!completion) return new Response(null, { status: 503 });
    return Response.json({ choices: [{ message: { content: JSON.stringify(completion) } }] });
  });
  const app = express();
  app.use(express.json());
  app.use(assessments);
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => {
    server.close();
    if (originalKey === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = originalKey;
  });
  async function interpret(fields = {}, signedIn = true) {
    const response = await request(`http://127.0.0.1:${server.address().port}/interpret`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(signedIn ? { Cookie: "crickdna=" + "a".repeat(64) } : {}) },
      body: JSON.stringify({ opening: " I play club cricket and want to hit harder. ", consent: true, ...fields }),
    });
    return { status: response.status, body: await response.json() };
  }

  assert.equal((await interpret({}, false)).status, 401);
  assert.equal((await interpret({ consent: false })).status, 400);
  assert.equal((await interpret({ opening: "Send this to fixture@example.test" })).status, 400);
  assert.equal(outbound, 0);
  assert.deepEqual(await interpret(), { status: 200, body: { hints: completion } });
  completion = { goal: "invented program", exercise: "do this" };
  assert.equal((await interpret()).status, 502);
  completion = null;
  assert.equal((await interpret()).status, 502);
  completion = { goal: "Speed between wickets" };
  assert.equal((await interpret()).status, 200);
  hits = 11;
  assert.equal((await interpret()).status, 429);
  assert.equal(outbound, 4);
});
