import { test } from "vitest";
import assert from "node:assert/strict";
import { findImports, lintAgentsMd, parseSections } from "./index.ts";

const good = `# AGENTS.md

Harbour Analytics head office. Read this first.

## 1. Stop switch
If PAUSE exists at the root, stop.

## 2. Start of every session
Read rules/core.md and the latest handoff.

## 3. The rules in short
- Evidence first.
- The author never reviews their own change.

## 4. End of every session
Write a handoff note with the exact next step.

## 5. Protected files
AGENTS.md, CLAUDE.md and rules/ change only by a pull request the owner merges.
`;

test("parseSections finds level-2 headings and strips their numbers", () => {
  const sections = parseSections(good);
  assert.deepEqual(sections.map((s) => s.title), ["Stop switch", "Start of every session", "The rules in short", "End of every session", "Protected files"]);
  assert.equal(sections[0].line, 5);
  assert.equal(sections[0].body, "If PAUSE exists at the root, stop.");
});

test("parseSections ignores deeper headings and anything inside a code fence", () => {
  const text = "## Rules\nKeep it short.\n### Detail\nmore\n```md\n## Not a heading\n```\n## 2) Next\nx";
  const sections = parseSections(text);
  assert.deepEqual(sections.map((s) => s.title), ["Rules", "Next"]);
  assert.match(sections[0].body, /### Detail/);
  assert.match(sections[0].body, /## Not a heading/);
});

test("a complete AGENTS.md has no problems", () => {
  assert.deepEqual(lintAgentsMd(good), []);
});

test("missing and empty sections are errors", () => {
  const text = good.replace("## 1. Stop switch\nIf PAUSE exists at the root, stop.\n", "").replace("Write a handoff note with the exact next step.\n", "");
  const problems = lintAgentsMd(text);
  assert.deepEqual(problems.map((p) => p.message), ["Missing section: Stop switch", "Empty section: End of every session"]);
  assert.ok(problems.every((p) => p.level === "error"));
  assert.equal(problems[1].line, parseSections(text).find((s) => s.title === "End of every session")?.line);
});

test("a section title used twice is an error, ignoring case", () => {
  const problems = lintAgentsMd(good + "\n## protected FILES\nAgain.\n");
  assert.equal(problems.length, 1);
  assert.match(problems[0].message, /^Duplicate section: protected FILES \(first at line \d+\)$/);
});

test("a long file is a warning, not an error", () => {
  const long = good + "\n" + Array.from({ length: 200 }, (_, i) => `- note ${i}`).join("\n");
  const problems = lintAgentsMd(long);
  assert.equal(problems.length, 1);
  assert.equal(problems[0].level, "warning");
  assert.equal(problems[0].line, 201);
  assert.match(problems[0].message, /keep it under 200/);
});

test("lintAgentsMd accepts your own list of required sections", () => {
  assert.deepEqual(lintAgentsMd("## Build\nnpm test\n", ["build"]), []);
});

test("findImports collects @paths but not code, code spans or e-mail addresses", () => {
  const text = [
    "Read and follow @AGENTS.md before anything else.",
    "@rules/core.md",
    "Ask mara@harbour.example if unsure.",
    "Mention `@README.md` without importing it.",
    "```",
    "@docs/not-this.md",
    "```",
    "See @~/.claude/my-notes.md and @docs/style.md too.",
  ].join("\n");
  assert.deepEqual(findImports(text), ["AGENTS.md", "rules/core.md", "~/.claude/my-notes.md", "docs/style.md"]);
});
