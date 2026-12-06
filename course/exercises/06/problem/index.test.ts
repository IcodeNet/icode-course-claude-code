import { test } from "vitest";
import assert from "node:assert/strict";
import { effectivePolicy, loadOrder, MANAGED, USER } from "./index.ts";

test("files load from broadest to most specific: managed, user, then root down to the working directory", () => {
  const existing = [USER, MANAGED, "/work/harbour/CLAUDE.md", "/work/CLAUDE.md", "/work/harbour/CLAUDE.local.md", "/work/harbour/.claude/CLAUDE.md"];
  assert.deepEqual(loadOrder("/work/harbour", existing), [
    MANAGED,
    USER,
    "/work/CLAUDE.md",
    "/work/harbour/CLAUDE.md",
    "/work/harbour/.claude/CLAUDE.md",
    "/work/harbour/CLAUDE.local.md",
  ]);
});

test("files below the working directory are not loaded at launch", () => {
  const existing = ["/work/harbour/CLAUDE.md", "/work/harbour/pipelines/CLAUDE.md"];
  assert.deepEqual(loadOrder("/work/harbour", existing), ["/work/harbour/CLAUDE.md"]);
});

test("touching a file in a subdirectory loads that subdirectory's files, once, in the order touched", () => {
  const existing = [
    "/work/harbour/CLAUDE.md",
    "/work/harbour/pipelines/CLAUDE.md",
    "/work/harbour/pipelines/ingest/CLAUDE.local.md",
    "/work/harbour/web/CLAUDE.md",
  ];
  const touched = ["/work/harbour/web/app.ts", "/work/harbour/pipelines/ingest/run.ts", "/work/harbour/web/page.ts", "/elsewhere/CLAUDE.md"];
  assert.deepEqual(loadOrder("/work/harbour", existing, touched), [
    "/work/harbour/CLAUDE.md",
    "/work/harbour/web/CLAUDE.md",
    "/work/harbour/pipelines/CLAUDE.md",
    "/work/harbour/pipelines/ingest/CLAUDE.local.md",
  ]);
});

test("AGENTS.md is read when no CLAUDE.md or CLAUDE.local.md exists at or above the working directory", () => {
  assert.deepEqual(loadOrder("/work/harbour", [USER, "/work/harbour/AGENTS.md"]), [USER, "/work/harbour/AGENTS.md"]);
  assert.deepEqual(loadOrder("/work/harbour", ["/work/harbour/AGENTS.md", "/work/harbour/CLAUDE.md"]), ["/work/harbour/CLAUDE.md"]);
});

test("a later file can tighten an allow", () => {
  const { policy, problems } = effectivePolicy([
    { source: "user", topic: "run-migrations", stance: "allow" },
    { source: "project", topic: "run-migrations", stance: "forbid" },
  ]);
  assert.deepEqual(policy["run-migrations"], { stance: "forbid", source: "project" });
  assert.deepEqual(problems, []);
});

test("a later file cannot relax a rule: the earlier one stands and the attempt is reported", () => {
  const { policy, problems } = effectivePolicy([
    { source: "managed", topic: "push-to-main", stance: "forbid" },
    { source: "local", topic: "push-to-main", stance: "allow" },
    { source: "project", topic: "tests-before-commit", stance: "require" },
    { source: "pipelines", topic: "tests-before-commit", stance: "allow" },
  ]);
  assert.equal(policy["push-to-main"].stance, "forbid");
  assert.equal(policy["tests-before-commit"].stance, "require");
  assert.deepEqual(problems, [
    { kind: "relaxation", topic: "push-to-main", source: "local", overrides: "managed" },
    { kind: "relaxation", topic: "tests-before-commit", source: "pipelines", overrides: "project" },
  ]);
});

test("require against forbid is a conflict, and repeating a stance is harmless", () => {
  const { policy, problems } = effectivePolicy([
    { source: "project", topic: "format-on-save", stance: "require" },
    { source: "project", topic: "format-on-save", stance: "require" },
    { source: "web", topic: "format-on-save", stance: "forbid" },
  ]);
  assert.deepEqual(policy["format-on-save"], { stance: "require", source: "project" });
  assert.deepEqual(problems, [{ kind: "conflict", topic: "format-on-save", source: "web", overrides: "project" }]);
});
