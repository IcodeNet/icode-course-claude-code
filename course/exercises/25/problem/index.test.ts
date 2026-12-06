import { test } from "vitest";
import assert from "node:assert/strict";
import { futureChecks, isLocked, planChecks, type CheckState, type ScheduledCheck } from "./index.ts";

const NOW = "2026-03-04T10:00:00.000Z";
const open: CheckState = { paused: false, continuousOn: true, openWork: ["PR #41", "branch agent/export-csv"] };
const check = (at: string): ScheduledCheck => ({ at, message: "Check: PR #41" });

test("futureChecks keeps checks after now, earliest first", () => {
  const list = [check("2026-03-04T11:30:00.000Z"), check("2026-03-04T09:00:00.000Z"), check(NOW), check("2026-03-04T11:00:00.000Z")];
  assert.deepEqual(futureChecks(NOW, list).map((c) => c.at), ["2026-03-04T11:00:00.000Z", "2026-03-04T11:30:00.000Z"]);
});

test("with no future checks, create the next one in an hour and a backup half an hour later", () => {
  const plan = planChecks(NOW, [check("2026-03-04T09:00:00.000Z")], open);
  assert.deepEqual(plan, {
    work: true,
    reason: "work",
    create: [
      { at: "2026-03-04T11:00:00.000Z", message: "Check: PR #41, branch agent/export-csv" },
      { at: "2026-03-04T11:30:00.000Z", message: "Check: PR #41, branch agent/export-csv" },
    ],
  });
});

test("with one future check, create only its backup", () => {
  const plan = planChecks(NOW, [check("2026-03-04T10:45:00.000Z")], open);
  assert.deepEqual(plan.create.map((c) => c.at), ["2026-03-04T11:15:00.000Z"]);
});

test("with two future checks, create nothing: checks never pile up", () => {
  const plan = planChecks(NOW, [check("2026-03-04T11:00:00.000Z"), check("2026-03-04T11:30:00.000Z"), check("2026-03-04T12:00:00.000Z")], open);
  assert.deepEqual(plan.create, []);
  assert.equal(plan.work, true);
});

test("PAUSE wins over everything: no work, nothing scheduled", () => {
  assert.deepEqual(planChecks(NOW, [], { ...open, paused: true }), { work: false, create: [], reason: "paused" });
  assert.deepEqual(planChecks(NOW, [], { ...open, paused: true, continuousOn: false, openWork: [] }).reason, "paused");
});

test("turning continuous mode off ends the chain", () => {
  assert.deepEqual(planChecks(NOW, [], { ...open, continuousOn: false }), { work: false, create: [], reason: "continuous mode is off" });
});

test("with nothing open, the chain ends and says so", () => {
  assert.deepEqual(planChecks(NOW, [], { ...open, openWork: [] }), { work: false, create: [], reason: "nothing open: the chain ends" });
});

test("a check that started under 40 minutes ago and has not finished holds the lock", () => {
  assert.equal(isLocked(NOW, { ...open, lastStart: "2026-03-04T09:25:00.000Z" }), true);
  assert.equal(isLocked(NOW, { ...open, lastStart: "2026-03-04T09:20:00.000Z" }), false, "40 minutes is stale");
  assert.equal(isLocked(NOW, { ...open, lastStart: "2026-03-04T09:50:00.000Z", lastFinished: true }), false);
  assert.equal(isLocked(NOW, open), false);
});

test("while locked, a check only confirms the schedule", () => {
  const plan = planChecks(NOW, [], { ...open, lastStart: "2026-03-04T09:45:00.000Z" });
  assert.equal(plan.work, false);
  assert.equal(plan.reason, "another check is running: confirm the schedule only");
  assert.equal(plan.create.length, 2, "it still keeps the chain alive");
});
