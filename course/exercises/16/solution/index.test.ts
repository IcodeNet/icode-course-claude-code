import { test } from "vitest";
import assert from "node:assert/strict";
import { mergeGate, parseReview, type CiRun, type PullRequest } from "./index.ts";

const HEAD = "9d41e07";
const comment = `## Review of #41

Reviewer: review-session-b
Commit: ${HEAD}
Verdict: READY

- [blocking] Empty months crash the export (resolved)
- [should-fix] Name the CSV after the report month
- [nit] Trailing space in the header row
`;
const pr: PullRequest = { author: "agent-session-a", headSha: HEAD, linesChanged: 120, filesChanged: 3, touchesProtected: false };
const green: CiRun = { sha: HEAD, conclusion: "success" };

test("parseReview reads the fields and the findings", () => {
  const review = parseReview(comment);
  assert.equal(review.reviewer, "review-session-b");
  assert.equal(review.commit, HEAD);
  assert.equal(review.verdict, "READY");
  assert.deepEqual(review.findings, [
    { severity: "blocking", text: "Empty months crash the export", resolved: true },
    { severity: "should-fix", text: "Name the CSV after the report month", resolved: false },
    { severity: "nit", text: "Trailing space in the header row", resolved: false },
  ]);
});

test("an unknown tag counts as blocking, and a missing verdict is NONE", () => {
  const review = parseReview("Reviewer: r\nCommit: abc1234\n* [major] Leaks the API key into logs\n");
  assert.equal(review.verdict, "NONE");
  assert.deepEqual(review.findings, [{ severity: "blocking", text: "Leaks the API key into logs", resolved: false }]);
  assert.equal(parseReview("verdict: changes").verdict, "CHANGES");
});

test("a READY review by someone else, on the head commit, with green CI, merges; should-fix comes back as a follow-up", () => {
  const result = mergeGate(pr, parseReview(comment), green);
  assert.deepEqual(result, { merge: true, reasons: [], followUps: ["Name the CSV after the report month"] });
});

test("the author reviewing their own change never counts", () => {
  const review = parseReview(comment.replace("review-session-b", "agent-session-a"));
  assert.deepEqual(mergeGate(pr, review, green).reasons, ["review by the author does not count"]);
});

test("a review of an older commit is stale, and CI must be green on the exact head", () => {
  const review = parseReview(comment.replace(`Commit: ${HEAD}`, "Commit: 1111111"));
  assert.deepEqual(mergeGate(pr, review, { sha: "1111111", conclusion: "success" }).reasons, [
    `review is for 1111111, head is ${HEAD}`,
    `CI ran on 1111111, head is ${HEAD}`,
  ]);
  assert.deepEqual(mergeGate(pr, parseReview(comment), { sha: HEAD, conclusion: "in_progress" }).reasons, ["CI is in_progress"]);
});

test("open blocking findings and a CHANGES verdict both block", () => {
  const review = parseReview(comment.replace("Verdict: READY", "Verdict: CHANGES").replace(" (resolved)", "") + "- [blocking] No test for leap years\n");
  assert.deepEqual(mergeGate(pr, review, green).reasons, ["verdict is CHANGES, not READY", "2 open blocking findings"]);
});

test("large pull requests are sent back to be split, and protected files go to the owner", () => {
  const big = { ...pr, linesChanged: 950, filesChanged: 22, touchesProtected: true };
  assert.deepEqual(mergeGate(big, parseReview(comment), green).reasons, [
    "too large: 950 lines in 22 files; split it",
    "touches protected files: the owner merges",
  ]);
  assert.equal(mergeGate({ ...pr, filesChanged: 16 }, parseReview(comment), green).merge, false);
  assert.equal(mergeGate({ ...pr, linesChanged: 400, filesChanged: 15 }, parseReview(comment), green).merge, true);
});

test("the limits can be set per repository", () => {
  assert.equal(mergeGate(pr, parseReview(comment), green, { maxLines: 100, maxFiles: 15 }).merge, false);
});
