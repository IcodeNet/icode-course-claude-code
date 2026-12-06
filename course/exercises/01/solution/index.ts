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
  let p = path.trim().replace(/\\/g, "/");
  while (p.startsWith("./")) p = p.slice(2);
  p = p.replace(/^\/+/, "").replace(/\/+$/, "").replace(/\/{2,}/g, "/");
  return p;
}

/** Judge a repository listing (every file path, relative to the root). A folder counts when any file sits inside it. */
export function kitCheck(paths: string[]): KitReport {
  const files = new Set(paths.map(normalisePath));
  const has = (path: string, kind: "file" | "folder") =>
    kind === "file" ? files.has(path) : [...files].some((f) => f.startsWith(path + "/"));
  const checks: Check[] = REQUIRED.map((r) =>
    has(r.path, r.kind)
      ? { id: r.id, status: "pass", message: `${r.path} found` }
      : { id: r.id, status: "fail", message: `${r.path}${r.kind === "folder" ? "/" : ""} missing: ${r.why}` },
  );
  const missing = checks.filter((c) => c.status === "fail").map((c) => c.id);
  return { ready: missing.length === 0, paused: files.has("PAUSE"), missing, checks };
}

/** One line per check ("✔ id: message" or "✖ id: message"), then a verdict line. A pause wins over everything. */
export function summary(report: KitReport): string {
  const lines = report.checks.map((c) => `${c.status === "pass" ? "✔" : "✖"} ${c.id}: ${c.message}`);
  if (report.paused) lines.push("Paused: a PAUSE file exists, so agents do no work.");
  else if (report.ready) lines.push("Ready: agents can start work.");
  else lines.push(`Not ready: add ${report.missing.length} missing item${report.missing.length === 1 ? "" : "s"} first.`);
  return lines.join("\n");
}
