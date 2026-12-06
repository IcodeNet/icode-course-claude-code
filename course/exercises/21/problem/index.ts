export type ActionKind =
  | "edit"
  | "open-pr"
  | "merge"
  | "deploy"
  | "create-resource"
  | "delete"
  | "publish-package"
  | "make-public"
  | "change-permissions"
  | "send-message"
  | "sign";

export interface Action {
  kind: ActionKind;
  /** One line a person can read in the queue, such as "Create a reporting database". */
  description: string;
  paths?: string[];
  /** Estimated cost per month in the team's currency; anything above 0 is spending money. */
  monthlyCost?: number;
  /** For send-message: the recipient's address. */
  recipient?: string;
  /** For deploy: the site. */
  site?: string;
}

export interface Policy {
  companyDomain: string;
  /** Sites the owner has signed off for agent deploys. */
  signedOffSites: string[];
  /** Exact paths, or folders ending in "/". */
  protectedPaths: string[];
}

export type Gate = "legal" | "money" | "deletion" | "publishing" | "permissions" | "external-message" | "protected-files";

export interface QueueItem {
  description: string;
  gate: Gate;
  recommendedDefault: string;
}

/** What the owner gets offered by default for each gate: the safe choice, so saying nothing is safe too. */
export const DEFAULTS: Record<Gate, string> = {
  legal: "Do not sign; the owner reads it first.",
  money: "No: stay on the free option until the owner confirms the monthly cost.",
  deletion: "Keep it: archive or leave a note instead of deleting.",
  publishing: "Do not publish; keep it private until the owner signs it off.",
  permissions: "Leave access as it is.",
  "external-message": "Do not send; keep it as a draft for the owner.",
  "protected-files": "Leave the pull request open for the owner to review and merge.",
};

/**
 * The owner gate an action falls under, or null when the agent may do it. Checked in this order:
 * legal (sign) · money (any monthlyCost above 0) · deletion (delete) · publishing (publish-package, make-public, and deploy
 * to a site not signed off) · permissions (change-permissions) · external-message (send-message to an address outside the
 * company domain) · protected-files (merge that touches a protected path). Editing and opening a PR are never gated.
 */
export function classifyAction(action: Action, policy: Policy): Gate | null {
  // TODO: check the gates in the order above. Compare e-mail domains ignoring case. A protected path is an exact
  // match, or a folder ("rules/") that the path starts with.
  throw new Error("Not implemented: classifyAction");
}

/** Split planned actions into what the agent does now and what waits in the owner's queue, keeping their order. */
export function route(actions: Action[], policy: Policy): { doNow: Action[]; ownerQueue: QueueItem[] } {
  // TODO: a QueueItem carries the action's description, its gate and DEFAULTS[gate].
  throw new Error("Not implemented: route");
}

/** "queue/0007-create-a-reporting-database.md": a four-digit number and a slug of lower-case letters, digits and hyphens. */
export function queueFileName(n: number, description: string): string {
  // TODO: runs of anything else become one hyphen; no hyphen at either end.
  throw new Error("Not implemented: queueFileName");
}

/** The queue file's text. */
export function renderQueueItem(item: QueueItem): string {
  // TODO: "# <description>", blank, "Gate: <gate>", "Recommended default: <default>", blank,
  // "The agent carries on with other work while this waits.", and a final newline.
  throw new Error("Not implemented: renderQueueItem");
}
