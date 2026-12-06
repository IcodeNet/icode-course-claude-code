import { test } from "vitest";
import assert from "node:assert/strict";
import { checkClaim, missingFor, rank, supportedLevel, type Evidence } from "./index.ts";

const SHA = "3f9c2ab";
const full: Evidence = {
  branch: "agent/export-csv",
  commit: SHA,
  pr: "#41",
  ci: { run: "run 1234", sha: SHA, conclusion: "success" },
  author: "agent-session-a",
  reviewer: "agent-session-b",
  mergedCommit: "77e01d4",
  observed: "CSV button downloads the March report on staging",
  progressNote: "progress/2026-03-04-export-csv.md",
};

test("rank orders the ladder and rejects unknown levels", () => {
  assert.equal(rank("planned"), 0);
  assert.equal(rank("ci-verified"), 4);
  assert.equal(rank("complete"), 8);
  assert.throws(() => rank("done"), /Unknown level: done/);
});

test("planned needs nothing; each level adds its own evidence", () => {
  assert.deepEqual(missingFor("planned", {}), []);
  assert.deepEqual(missingFor("in-progress", {}), ["branch"]);
  assert.deepEqual(missingFor("on-origin", { branch: "b" }), ["commit", "pr"]);
  assert.deepEqual(missingFor("complete", full), []);
});

test("a commit must look like a SHA, not a sentence", () => {
  assert.deepEqual(missingFor("committed-locally", { branch: "b", commit: "the latest one" }), ["commit"]);
  assert.deepEqual(missingFor("committed-locally", { branch: "b", commit: "3F9C2AB" }), ["commit"], "lower-case hex only");
});

test("CI counts only on the exact commit, and only when green", () => {
  const base = { branch: "b", commit: SHA, pr: "#41" };
  assert.deepEqual(missingFor("ci-verified", base), ["ci"]);
  assert.deepEqual(missingFor("ci-verified", { ...base, ci: { run: "r", sha: "0000000", conclusion: "success" } }), ["ci on this commit"]);
  assert.deepEqual(missingFor("ci-verified", { ...base, ci: { run: "r", sha: SHA, conclusion: "failure" } }), ["green ci"]);
});

test("reviewed needs a reviewer who is not the author", () => {
  const base = { ...full, mergedCommit: undefined };
  assert.deepEqual(missingFor("reviewed", { ...base, reviewer: base.author }), ["independent reviewer"]);
  assert.deepEqual(missingFor("reviewed", { ...base, author: undefined, reviewer: undefined }), ["author", "reviewer"]);
});

test("supportedLevel climbs until the first gap", () => {
  assert.equal(supportedLevel({}), "planned");
  assert.equal(supportedLevel({ branch: "b", commit: SHA }), "committed-locally");
  assert.equal(supportedLevel({ ...full, reviewer: full.author }), "ci-verified");
  assert.equal(supportedLevel({ ...full, observed: undefined }), "merged");
  assert.equal(supportedLevel(full), "complete");
});

test("supportedLevel does not skip a gap, even if higher evidence exists", () => {
  assert.equal(supportedLevel({ ...full, pr: undefined }), "committed-locally");
});

test("checkClaim says ok, or names the gap and the honest level", () => {
  assert.equal(checkClaim({ item: "CSV export", level: "complete", evidence: full }), "ok");
  assert.equal(
    checkClaim({ item: "CSV export", level: "merged", evidence: { branch: "agent/export-csv", commit: SHA, pr: "#41" } }),
    "CSV export: claims merged, evidence supports on-origin (missing: ci, author, reviewer, mergedCommit)",
  );
});
