import { test } from "vitest";
import assert from "node:assert/strict";
import { addedLines, scanDiff, scanLine } from "./index.ts";

// Fake secrets are assembled at run time, so no file in this repository contains one that a scanner would flag.
const awsKey = "AKIA" + "Z".repeat(16);
const ghToken = "gh" + "p_" + "a1B2c3D4".repeat(5);
const keyHeader = "-----BEGIN " + "RSA PRIVATE KEY-----";
const accountKey = "AccountKey=" + "q".repeat(30) + "==";

const diff = [
  "diff --git a/src/client.ts b/src/client.ts",
  "index 1111111..2222222 100644",
  "--- a/src/client.ts",
  "+++ b/src/client.ts",
  "@@ -10,4 +10,5 @@ export function client() {",
  "   const region = 'eu-west-2';",
  `-  const key = process.env.REPORTS_KEY;`,
  `+  const key = "${awsKey}";`,
  "+  const timeout = 30;",
  "   return connect(region, key);",
  "@@ -40,2 +41,3 @@",
  "   // retries",
  `+  const apiKey = "${"s3cr3tValue" + "99"}";`,
  "diff --git a/old.txt b/old.txt",
  "--- a/old.txt",
  "+++ /dev/null",
  "@@ -1 +0,0 @@",
  `-token = "${"zzzzzzzzzzzz"}"`,
].join("\n");

test("addedLines tracks files and new-file line numbers", () => {
  assert.deepEqual(addedLines(diff), [
    { file: "src/client.ts", line: 11, text: `  const key = "${awsKey}";` },
    { file: "src/client.ts", line: 12, text: "  const timeout = 30;" },
    { file: "src/client.ts", line: 42, text: `  const apiKey = "s3cr3tValue99";` },
  ]);
});

test("scanLine recognises well-known key formats", () => {
  assert.deepEqual(scanLine(`aws = ${awsKey}`), [{ rule: "aws-access-key", match: awsKey }]);
  assert.deepEqual(scanLine(`GH=${ghToken}`).map((h) => h.rule), ["github-token"]);
  assert.deepEqual(scanLine(keyHeader).map((h) => h.rule), ["private-key"]);
  assert.deepEqual(scanLine(`conn: "DefaultEndpointsProtocol=https;${accountKey}"`).map((h) => h.rule), ["connection-string"]);
  assert.deepEqual(scanLine("postgres://reports:" + "hunter2hunter2" + "@db.internal:5432/x"), [{ rule: "password-in-url", match: "hunter2hunter2" }]);
});

test("scanLine catches secret-looking assignments but not placeholders or references", () => {
  assert.deepEqual(scanLine(`password = "${"Tr0ub4dor" + "&3"}"`), [{ rule: "assignment", match: "Tr0ub4dor&3" }]);
  assert.deepEqual(scanLine("API_KEY: " + "abcd1234efgh"), [{ rule: "assignment", match: "abcd1234efgh" }]);
  assert.deepEqual(scanLine("api_key: ${{ secrets.REPORTS_KEY }}"), []);
  assert.deepEqual(scanLine("const token = process.env.REPORTS_TOKEN;"), []);
  assert.deepEqual(scanLine('password = "<your-password>"'), []);
  assert.deepEqual(scanLine('secret = "changeme"'), []);
  assert.deepEqual(scanLine("token = short"), [], "too short to be a real secret");
  assert.deepEqual(scanLine("const timeout = 30;"), []);
});

test("scanDiff reports file, line and rule, and never the secret", () => {
  const findings = scanDiff(diff);
  assert.deepEqual(findings, [
    { file: "src/client.ts", line: 11, rule: "aws-access-key", preview: "AKIA…" },
    { file: "src/client.ts", line: 42, rule: "assignment", preview: "s3cr…" },
  ]);
  assert.ok(findings.every((f) => !f.preview.includes(awsKey)));
});

test("a .env file is a finding of its own; .env.example is fine", () => {
  const envDiff = ["+++ b/.env", "@@ -0,0 +1,2 @@", "+DEBUG=true", "+PORT=8080", "+++ b/config/.env.example", "@@ -0,0 +1 @@", "+PORT=8080"].join("\n");
  assert.deepEqual(scanDiff(envDiff), [{ file: ".env", line: 0, rule: "env-file", preview: "" }]);
  assert.equal(scanDiff(["+++ b/app/.env.local", "@@ -0,0 +1 @@", "+X=1"].join("\n"))[0].rule, "env-file");
});

test("removed lines are never reported", () => {
  assert.deepEqual(scanDiff(["+++ b/a.ts", "@@ -1,1 +1,1 @@", `-const k = "${awsKey}";`, "+const k = process.env.K;"].join("\n")), []);
});
