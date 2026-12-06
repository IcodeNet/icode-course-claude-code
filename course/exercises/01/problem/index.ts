/** One line of the kit check. */
export interface Check {
  id: string;
  status: "pass" | "fail";
  message: string;
}

export interface KitReport {
  /** True when every required check passes. */
  ready: boolean;
  /** True when a PAUSE file sits at the root: agents stop and do nothing else. */
  paused: boolean;
  /** Ids of the checks that failed, in order. */
  missing: string[];
  checks: Check[];
}

/** What a head-office repository for agents needs before an agent can work in it. */
export const REQUIRED: { id: string; path: string; kind: "file" | "folder"; why: string }[] = [
  { id: "agents-md", path: "AGENTS.md", kind: "file", why: "the rules every agent reads first" },
  { id: "claude-md", path: "CLAUDE.md", kind: "file", why: "points Claude Code at AGENTS.md" },
  { id: "core-rules", path: "rules/core.md", kind: "file", why: "the detailed rules" },
  { id: "queue", path: "queue", kind: "folder", why: "questions waiting for the owner" },
  { id: "handoffs", path: "handoffs", kind: "folder", why: "notes from one session to the next" },
];

/** Forward slashes, no leading "./" or "/", no trailing "/". */
export function normalisePath(path: string): string {
  // TODO: turn backslashes into slashes, strip leading "./" and "/", trailing "/", and collapse "//".
  throw new Error("Not implemented: normalisePath");
}

/** Judge a repository listing (every file path, relative to the root). A folder counts when any file sits inside it. */
export function kitCheck(paths: string[]): KitReport {
  // TODO: one Check per REQUIRED entry, in order. Pass message: "<path> found".
  // Fail message: "<path> missing: <why>" (folders get a trailing "/": "queue/ missing: ...").
  // paused is true when the root holds a file named PAUSE.
  throw new Error("Not implemented: kitCheck");
}

/** One line per check ("✔ id: message" or "✖ id: message"), then a verdict line. A pause wins over everything. */
export function summary(report: KitReport): string {
  // TODO: verdicts: "Paused: a PAUSE file exists, so agents do no work.", "Ready: agents can start work.",
  // or "Not ready: add N missing item(s) first." ("1 missing item", "2 missing items").
  throw new Error("Not implemented: summary");
}
