import { test } from "vitest";
import assert from "node:assert/strict";
import { fillSlots, overlaps, validateBrief, type Brief } from "./index.ts";

const brief = (id: string, files: string[], extra: Partial<Brief> = {}): Brief => ({
  id,
  goal: `Do ${id}`,
  branch: `agent/${id}`,
  files,
  doneWhen: ["npm test passes"],
  ...extra,
});

test("a complete brief has no problems", () => {
  assert.deepEqual(validateBrief(brief("export-csv", ["src/export.ts"])), []);
});

test("validateBrief reports every gap, in order", () => {
  assert.deepEqual(validateBrief({ id: "x", goal: " ", branch: "main", files: [], doneWhen: [] }), [
    "Missing goal",
    "Branch must not be the default branch: main",
    "No files: a brief names the files it may change",
    "No done-when: a brief says how to tell it is finished",
  ]);
  assert.deepEqual(validateBrief(brief("y", ["a.ts"], { branch: "" })), ["Missing branch"]);
});

test("overlaps sees the same file and folders that contain each other", () => {
  assert.equal(overlaps(["src/a.ts"], ["src/a.ts", "x"]), true);
  assert.equal(overlaps(["src/"], ["src/deep/b.ts"]), true);
  assert.equal(overlaps(["docs/guide.md"], ["docs/"]), true);
  assert.equal(overlaps(["src/a.ts"], ["src/ab.ts"]), false);
  assert.equal(overlaps(["src-old/"], ["src/a.ts"]), false);
});

test("free slots fill in priority order up to the cap", () => {
  const queue = [brief("a", ["a.ts"]), brief("b", ["b.ts"]), brief("c", ["c.ts"]), brief("d", ["d.ts"])];
  const result = fillSlots([brief("running", ["r.ts"])], queue, 3);
  assert.deepEqual(result.start, ["a", "b"]);
  assert.deepEqual(result.waiting, [
    { id: "c", reason: "no free slot" },
    { id: "d", reason: "no free slot" },
  ]);
});

test("a brief that overlaps a running or newly started agent waits; a later one can still start", () => {
  const running = [brief("reports", ["src/reports/"])];
  const queue = [brief("fix-chart", ["src/reports/chart.ts"]), brief("docs", ["docs/"]), brief("docs-typo", ["docs/intro.md"]), brief("ci", ["scripts/ci.sh"])];
  const result = fillSlots(running, queue, 3);
  assert.deepEqual(result.start, ["docs", "ci"]);
  assert.deepEqual(result.waiting, [
    { id: "fix-chart", reason: "overlaps reports" },
    { id: "docs-typo", reason: "overlaps docs" },
  ]);
});

test("one branch per workstream: a brief on a busy branch waits", () => {
  const result = fillSlots([brief("a", ["a.ts"])], [brief("b", ["b.ts"], { branch: "agent/a" })], 3);
  assert.deepEqual(result, { start: [], waiting: [{ id: "b", reason: "branch in use by a" }] });
});

test("an invalid brief never starts, even with free slots", () => {
  const result = fillSlots([], [brief("vague", [], { doneWhen: [] }), brief("good", ["g.ts"])], 2);
  assert.deepEqual(result.start, ["good"]);
  assert.deepEqual(result.waiting, [{ id: "vague", reason: "invalid brief: No files: a brief names the files it may change" }]);
});

test("a full house starts nothing", () => {
  const running = [brief("a", ["a.ts"]), brief("b", ["b.ts"])];
  assert.deepEqual(fillSlots(running, [brief("c", ["c.ts"])], 2).start, []);
});
