import { test } from "vitest";
import assert from "node:assert/strict";
import { parseHandoff, renderHandoff, validateHandoff, type Handoff } from "./index.ts";

const note = `# Handoff 2026-03-04

Written at the end of the evening session.

## Done
- CSV export merged: PR #41, merge commit 77e01d4
- Chart legend fix: https://example.org/harbour/reports/pull/43

## In flight
- \`agent/docs-refresh\`: rewriting docs/reports.md, about half done
* PR #44 waiting for its review

## Notes
- this section is not part of the shape

## Next step
- Review PR #44 against \`rules/core.md\` section 2, then merge if READY

## Waiting on the owner
- queue/0007-create-a-reporting-database.md
`;

test("parseHandoff reads the date and the bullets of each known section", () => {
  assert.deepEqual(parseHandoff(note), {
    date: "2026-03-04",
    done: ["CSV export merged: PR #41, merge commit 77e01d4", "Chart legend fix: https://example.org/harbour/reports/pull/43"],
    inFlight: ["`agent/docs-refresh`: rewriting docs/reports.md, about half done", "PR #44 waiting for its review"],
    nextStep: ["Review PR #44 against `rules/core.md` section 2, then merge if READY"],
    waiting: ["queue/0007-create-a-reporting-database.md"],
  });
});

test("section names are matched ignoring case", () => {
  assert.deepEqual(parseHandoff("# Handoff 2026-03-05\n## NEXT STEP\n- Run `npm test` on `agent/x`\n").nextStep, ["Run `npm test` on `agent/x`"]);
});

test("a good note has no problems", () => {
  assert.deepEqual(validateHandoff(parseHandoff(note)), []);
});

test("vague notes are caught item by item", () => {
  const vague: Handoff = {
    date: "",
    done: ["Finished the export", "Fixed tests in a1b2c3d"],
    inFlight: ["the docs thing"],
    nextStep: ["Keep going"],
    waiting: [],
  };
  assert.deepEqual(validateHandoff(vague), [
    "Missing date: the title is '# Handoff YYYY-MM-DD'",
    "Done item has no evidence: Finished the export",
    "In-flight item names no branch, PR or agent: the docs thing",
    "Next step is not exact: name the branch, PR, file or command",
  ]);
});

test("exactly one next step", () => {
  const base = parseHandoff(note);
  assert.deepEqual(validateHandoff({ ...base, nextStep: [] }), ["No next step"]);
  assert.deepEqual(validateHandoff({ ...base, nextStep: ["Review #44", "Merge #45"] }), ["More than one next step: pick the one that comes first"]);
});

test("a commit SHA must stand alone as lower-case hex", () => {
  const base = parseHandoff(note);
  assert.equal(validateHandoff({ ...base, done: ["Updated deadbeefcafe"] }).length, 0);
  assert.equal(validateHandoff({ ...base, done: ["Updated DEADBEEFCAFE"] }).length, 1);
  assert.equal(validateHandoff({ ...base, done: ["Updated the abcdefghijk module"] }).length, 1);
});

test("renderHandoff writes the standard shape, and parsing it gives the note back", () => {
  const data: Handoff = {
    date: "2026-03-05",
    done: ["Docs refresh merged: PR #45"],
    inFlight: [],
    nextStep: ["Start `agent/export-xlsx` from queue item 0009"],
    waiting: [],
  };
  const text = renderHandoff(data);
  assert.equal(
    text,
    [
      "# Handoff 2026-03-05",
      "",
      "## Done",
      "- Docs refresh merged: PR #45",
      "",
      "## In flight",
      "- (none)",
      "",
      "## Next step",
      "- Start `agent/export-xlsx` from queue item 0009",
      "",
      "## Waiting on the owner",
      "- (none)",
      "",
    ].join("\n"),
  );
  const back = parseHandoff(text);
  assert.deepEqual(back.done, data.done);
  assert.deepEqual(back.nextStep, data.nextStep);
  assert.deepEqual(back.inFlight, [], "(none) is not an item");
  assert.deepEqual(validateHandoff(back), []);
});
