import { test } from "vitest";
import assert from "node:assert/strict";
import { classifyChange, matches, planPullRequests } from "./index.ts";

test("exact patterns match only that path", () => {
  assert.equal(matches("AGENTS.md", "AGENTS.md"), true);
  assert.equal(matches("docs/AGENTS.md", "AGENTS.md"), false, "patterns are relative to the root");
  assert.equal(matches("package.json", "package.json"), true);
  assert.equal(matches("web/package.json", "package.json"), false);
});

test("folder patterns match everything inside the folder, and nothing beside it", () => {
  assert.equal(matches("rules/core.md", "rules/"), true);
  assert.equal(matches("rules/team/style.md", "rules/"), true);
  assert.equal(matches("rules-draft.md", "rules/"), false);
  assert.equal(matches(".github/workflows/ci.yml", ".github/"), true);
});

test("globs: * stays inside one segment, **/ crosses folders, dots are literal", () => {
  assert.equal(matches("key.pem", "**/*.pem"), true);
  assert.equal(matches("certs/prod/key.pem", "**/*.pem"), true);
  assert.equal(matches("certs/keyXpem", "**/*.pem"), false, "the dot is not a wildcard");
  assert.equal(matches("docs/a.md", "docs/*.md"), true);
  assert.equal(matches("docs/deep/a.md", "docs/*.md"), false);
});

test("classifyChange splits a change and keeps the order", () => {
  const result = classifyChange(["src/report.ts", "CLAUDE.md", "rules/core.md", "README.md"]);
  assert.deepEqual(result, { protected: ["CLAUDE.md", "rules/core.md"], ordinary: ["src/report.ts", "README.md"] });
});

test("classifyChange accepts the repository's own patterns", () => {
  assert.deepEqual(classifyChange(["infra/main.tf", "src/a.ts"], ["infra/"]), { protected: ["infra/main.tf"], ordinary: ["src/a.ts"] });
});

test("a mixed change becomes two pull requests, the ordinary one first", () => {
  assert.deepEqual(planPullRequests(["src/report.ts", ".claude/settings.json", "tests/report.test.ts"]), [
    { paths: ["src/report.ts", "tests/report.test.ts"], mergedBy: "after-review" },
    { paths: [".claude/settings.json"], mergedBy: "owner" },
  ]);
});

test("a change of one kind stays one pull request; an empty change plans nothing", () => {
  assert.deepEqual(planPullRequests(["src/a.ts"]), [{ paths: ["src/a.ts"], mergedBy: "after-review" }]);
  assert.deepEqual(planPullRequests(["AGENTS.md"]), [{ paths: ["AGENTS.md"], mergedBy: "owner" }]);
  assert.deepEqual(planPullRequests([]), []);
});
