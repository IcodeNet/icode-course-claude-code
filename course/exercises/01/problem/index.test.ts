import { test } from "vitest";
import assert from "node:assert/strict";
import { kitCheck, normalisePath, summary } from "./index.ts";

const complete = ["AGENTS.md", "CLAUDE.md", "rules/core.md", "queue/0001-domain.md", "handoffs/2026-03-02.md", "README.md"];

test("normalisePath tidies the paths a listing tool might give you", () => {
  assert.equal(normalisePath("./rules/core.md"), "rules/core.md");
  assert.equal(normalisePath("rules\\core.md"), "rules/core.md");
  assert.equal(normalisePath("/queue/"), "queue");
  assert.equal(normalisePath("handoffs//a.md"), "handoffs/a.md");
});

test("a complete kit is ready, not paused, and every check passes", () => {
  const report = kitCheck(complete);
  assert.equal(report.ready, true);
  assert.equal(report.paused, false);
  assert.deepEqual(report.missing, []);
  assert.deepEqual(report.checks.map((c) => c.id), ["agents-md", "claude-md", "core-rules", "queue", "handoffs"]);
  assert.ok(report.checks.every((c) => c.status === "pass"));
  assert.equal(report.checks[0].message, "AGENTS.md found");
});

test("a folder counts only when a file sits inside it", () => {
  const report = kitCheck(["AGENTS.md", "CLAUDE.md", "rules/core.md", "queue", "handoffs-old/a.md"]);
  assert.deepEqual(report.missing, ["queue", "handoffs"]);
  const queue = report.checks.find((c) => c.id === "queue");
  assert.equal(queue?.message, "queue/ missing: questions waiting for the owner");
});

test("missing files fail with the reason they matter", () => {
  const report = kitCheck(["./AGENTS.md", "queue/a.md", "handoffs/b.md"]);
  assert.equal(report.ready, false);
  assert.deepEqual(report.missing, ["claude-md", "core-rules"]);
  assert.match(report.checks[1].message, /^CLAUDE\.md missing: /);
});

test("a PAUSE file at the root is noticed; one deeper down is not", () => {
  assert.equal(kitCheck([...complete, "PAUSE"]).paused, true);
  assert.equal(kitCheck([...complete, "docs/PAUSE"]).paused, false);
});

test("summary prints a line per check and a verdict", () => {
  assert.equal(summary(kitCheck(complete)).split("\n").at(-1), "Ready: agents can start work.");
  const one = summary(kitCheck(complete.filter((p) => p !== "CLAUDE.md")));
  assert.match(one, /^✖ claude-md: /m);
  assert.match(one, /^✔ agents-md: AGENTS\.md found$/m);
  assert.match(one, /Not ready: add 1 missing item first\.$/);
  assert.match(summary(kitCheck(["AGENTS.md"])), /add 4 missing items first\.$/);
});

test("a pause wins over readiness", () => {
  const text = summary(kitCheck([...complete, "PAUSE"]));
  assert.equal(text.split("\n").length, 6);
  assert.match(text, /^Paused: a PAUSE file exists, so agents do no work\.$/m);
  assert.doesNotMatch(text, /Ready/);
});
