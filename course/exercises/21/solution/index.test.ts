import { test } from "vitest";
import assert from "node:assert/strict";
import { classifyAction, DEFAULTS, queueFileName, renderQueueItem, route, type Action, type Policy } from "./index.ts";

const policy: Policy = { companyDomain: "harbour.example", signedOffSites: ["staging-reports"], protectedPaths: ["AGENTS.md", "rules/", ".github/"] };
const a = (kind: Action["kind"], extra: Partial<Action> = {}): Action => ({ kind, description: `${kind} something`, ...extra });

test("everyday engineering is not gated", () => {
  assert.equal(classifyAction(a("edit", { paths: ["src/a.ts"] }), policy), null);
  assert.equal(classifyAction(a("open-pr", { paths: ["rules/core.md"] }), policy), null, "proposing a protected change is fine");
  assert.equal(classifyAction(a("merge", { paths: ["src/a.ts"] }), policy), null);
  assert.equal(classifyAction(a("deploy", { site: "staging-reports" }), policy), null, "a signed-off site");
  assert.equal(classifyAction(a("send-message", { recipient: "mara@Harbour.example" }), policy), null, "inside the company");
  assert.equal(classifyAction(a("create-resource", { monthlyCost: 0 }), policy), null, "a free resource");
});

test("each gate is recognised", () => {
  assert.equal(classifyAction(a("sign"), policy), "legal");
  assert.equal(classifyAction(a("create-resource", { monthlyCost: 40 }), policy), "money");
  assert.equal(classifyAction(a("delete", { paths: ["old/"] }), policy), "deletion");
  assert.equal(classifyAction(a("publish-package"), policy), "publishing");
  assert.equal(classifyAction(a("make-public"), policy), "publishing");
  assert.equal(classifyAction(a("deploy", { site: "public-reports" }), policy), "publishing");
  assert.equal(classifyAction(a("deploy"), policy), "publishing", "no site named is not signed off");
  assert.equal(classifyAction(a("change-permissions"), policy), "permissions");
  assert.equal(classifyAction(a("send-message", { recipient: "buyer@client.example" }), policy), "external-message");
  assert.equal(classifyAction(a("send-message"), policy), "external-message", "an unknown recipient is outside");
  assert.equal(classifyAction(a("merge", { paths: ["src/a.ts", ".github/workflows/ci.yml"] }), policy), "protected-files");
});

test("the order decides which gate is named when several apply", () => {
  assert.equal(classifyAction(a("deploy", { site: "public-reports", monthlyCost: 15 }), policy), "money");
  assert.equal(classifyAction(a("sign", { monthlyCost: 99 }), policy), "legal");
});

test("route keeps safe work moving and queues the rest with a safe default", () => {
  const actions = [
    a("edit", { description: "Fix chart legend" }),
    a("create-resource", { description: "Create a reporting database", monthlyCost: 40 }),
    a("open-pr", { description: "Open PR for the legend fix" }),
    a("send-message", { description: "E-mail the March report to the client", recipient: "ops@client.example" }),
  ];
  const { doNow, ownerQueue } = route(actions, policy);
  assert.deepEqual(doNow.map((x) => x.description), ["Fix chart legend", "Open PR for the legend fix"]);
  assert.deepEqual(ownerQueue, [
    { description: "Create a reporting database", gate: "money", recommendedDefault: DEFAULTS.money },
    { description: "E-mail the March report to the client", gate: "external-message", recommendedDefault: DEFAULTS["external-message"] },
  ]);
});

test("queue files get a numbered, readable name", () => {
  assert.equal(queueFileName(7, "Create a reporting database"), "queue/0007-create-a-reporting-database.md");
  assert.equal(queueFileName(123, "  E-mail the March report (client)! "), "queue/0123-e-mail-the-march-report-client.md");
});

test("a queue item says what, which gate, and the safe default", () => {
  const text = renderQueueItem({ description: "Create a reporting database", gate: "money", recommendedDefault: DEFAULTS.money });
  assert.equal(
    text,
    "# Create a reporting database\n\nGate: money\nRecommended default: No: stay on the free option until the owner confirms the monthly cost.\n\nThe agent carries on with other work while this waits.\n",
  );
});
