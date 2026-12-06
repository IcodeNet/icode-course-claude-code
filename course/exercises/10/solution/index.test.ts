import { test } from "vitest";
import assert from "node:assert/strict";
import { LISTING_LIMIT, parseSkill, pickSkill, skillListing } from "./index.ts";

const release = `---
name: release-notes
description: "Write release notes from merged pull requests since the last tag"
when_to_use: When someone asks for a changelog or release summary
allowed-tools: Bash(git log *)
---

# Release notes

1. List merged pull requests since the last tag.
2. Group them by area.
`;

const deploy = `---
description: Deploy the reporting site to production
disable-model-invocation: true
---
Run the deploy script and watch the health check.`;

const review = `---
name: review-pr
description: Review a pull request and record blocking, should-fix and nit findings
---
Read the diff first.`;

test("parseSkill reads the frontmatter and keeps the body separate", () => {
  const skill = parseSkill(release, "release-notes");
  assert.equal(skill.name, "release-notes");
  assert.equal(skill.description, "Write release notes from merged pull requests since the last tag");
  assert.equal(skill.whenToUse, "When someone asks for a changelog or release summary");
  assert.equal(skill.modelInvocable, true);
  assert.match(skill.body, /^# Release notes/);
  assert.deepEqual(skill.problems, []);
});

test("the folder name is the default name, and disable-model-invocation hides a skill from the model", () => {
  const skill = parseSkill(deploy, "deploy-site");
  assert.equal(skill.name, "deploy-site");
  assert.equal(skill.modelInvocable, false);
  assert.equal(skill.body, "Run the deploy script and watch the health check.");
});

test("frontmatter counts only on the first line, and a skill without a description is reported", () => {
  const late = parseSkill("\n---\ndescription: too late\n---\nBody", "late");
  assert.equal(late.description, "");
  assert.deepEqual(late.problems, [
    "No frontmatter: the opening --- must be the first line",
    "Missing description: Claude cannot tell when to use this skill",
  ]);
  assert.equal(parseSkill("---\nname: x\n---\nBody", "x").problems.length, 1);
});

test("the listing shows model-invocable skills only, sorted, with when_to_use appended", () => {
  const skills = [parseSkill(review, "review-pr"), parseSkill(deploy, "deploy-site"), parseSkill(release, "release-notes")];
  assert.equal(
    skillListing(skills),
    [
      "- release-notes: Write release notes from merged pull requests since the last tag When someone asks for a changelog or release summary",
      "- review-pr: Review a pull request and record blocking, should-fix and nit findings",
    ].join("\n"),
  );
});

test("the listing cuts long descriptions at the limit", () => {
  const long = parseSkill(`---\nname: long\ndescription: ${"x".repeat(LISTING_LIMIT + 100)}\n---\n`, "long");
  assert.equal(skillListing([long]).length, "- long: ".length + LISTING_LIMIT);
});

test("pickSkill matches the request to descriptions, never to a skill the model cannot invoke", () => {
  const skills = [parseSkill(review, "review-pr"), parseSkill(deploy, "deploy-site"), parseSkill(release, "release-notes")];
  assert.equal(pickSkill("Please write the changelog for this release", skills), "release-notes");
  assert.equal(pickSkill("Can you review pull request 42?", skills), "review-pr");
  assert.equal(pickSkill("Deploy the reporting site to production now", skills), null);
  assert.equal(pickSkill("hi", skills), null);
});

test("ties go to the name first in alphabetical order", () => {
  const a = parseSkill("---\nname: zeta\ndescription: tidy imports\n---\n", "zeta");
  const b = parseSkill("---\nname: alpha\ndescription: tidy imports\n---\n", "alpha");
  assert.equal(pickSkill("tidy the imports", [a, b]), "alpha");
});
