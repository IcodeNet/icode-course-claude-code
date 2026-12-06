import { test } from "vitest";
import assert from "node:assert/strict";
import { nextReset, onWake, parseLimitMessage, planWakeUp, type StoppedAgent } from "./index.ts";

const stopped: StoppedAgent[] = [
  { id: "agent-7", task: "CSV export tests on agent/export-csv" },
  { id: "agent-9", task: "review of PR #41" },
];

test("parseLimitMessage reads 12-hour and 24-hour reset times", () => {
  assert.deepEqual(parseLimitMessage("You've hit your 5-hour limit · resets 3:40pm"), { hour: 15, minute: 40 });
  assert.deepEqual(parseLimitMessage("You've hit your 5-hour limit · resets 9am"), { hour: 9, minute: 0 });
  assert.deepEqual(parseLimitMessage("You've hit your weekly limit, resets 12:05am"), { hour: 0, minute: 5 });
  assert.deepEqual(parseLimitMessage("You've hit your 5-hour limit · resets 12pm"), { hour: 12, minute: 0 });
  assert.deepEqual(parseLimitMessage("you've HIT YOUR 5-hour limit, resets 15:40"), { hour: 15, minute: 40 });
});

test("parseLimitMessage refuses anything that is not a clear limit message", () => {
  assert.equal(parseLimitMessage("Tests failed: resets 3pm"), null);
  assert.equal(parseLimitMessage("You've hit your 5-hour limit · resets 15"), null, "a bare hour is ambiguous");
  assert.equal(parseLimitMessage("You've hit your 5-hour limit · resets 13pm"), null);
  assert.equal(parseLimitMessage("You've hit your 5-hour limit · resets 25:00"), null);
});

test("nextReset is later today, or tomorrow when the time has passed", () => {
  assert.equal(nextReset("2026-03-04T13:10:00.000Z", { hour: 15, minute: 40 }), "2026-03-04T15:40:00.000Z");
  assert.equal(nextReset("2026-03-04T23:30:00.000Z", { hour: 0, minute: 5 }), "2026-03-05T00:05:00.000Z");
  assert.equal(nextReset("2026-03-04T15:40:00.000Z", { hour: 15, minute: 40 }), "2026-03-05T15:40:00.000Z");
});

test("planWakeUp schedules one wake-up two minutes after the reset, naming every stopped agent and its task", () => {
  assert.deepEqual(planWakeUp("2026-03-04T13:10:00.000Z", "You've hit your 5-hour limit · resets 3:40pm", stopped, []), {
    at: "2026-03-04T15:42:00.000Z",
    message: "Resume after the usage limit: agent-7 (CSV export tests on agent/export-csv); agent-9 (review of PR #41)",
  });
});

test("planWakeUp never duplicates a wake-up, and ignores other messages", () => {
  const limit = "You've hit your 5-hour limit · resets 3:40pm";
  assert.equal(planWakeUp("2026-03-04T13:10:00.000Z", limit, stopped, [{ at: "2026-03-04T15:42:00.000Z", message: "x" }]), null);
  assert.notEqual(planWakeUp("2026-03-04T13:10:00.000Z", limit, stopped, [{ at: "2026-03-04T14:00:00.000Z", message: "earlier" }]), null);
  assert.equal(planWakeUp("2026-03-04T13:10:00.000Z", "Build failed", stopped, []), null);
});

test("onWake resumes each stopped agent once and never starts a duplicate", () => {
  assert.deepEqual(onWake("2026-03-04T15:42:00.000Z", false, [...stopped, stopped[0]], ["agent-9"]), { resume: ["agent-7"], retryAt: null });
});

test("onWake retries in 15 minutes if the limit still applies", () => {
  assert.deepEqual(onWake("2026-03-04T15:42:00.000Z", true, stopped, []), { resume: [], retryAt: "2026-03-04T15:57:00.000Z" });
});
