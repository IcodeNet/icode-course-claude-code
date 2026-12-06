export const MANAGED = "/etc/claude-code/CLAUDE.md";
export const USER = "~/.claude/CLAUDE.md";

/** Directories from the filesystem root down to dir: "/repo/app" gives ["/", "/repo", "/repo/app"]. */
export function ancestors(dir: string): string[] {
  const parts = dir.split("/").filter(Boolean);
  return ["/", ...parts.map((_, i) => "/" + parts.slice(0, i + 1).join("/"))];
}

/**
 * The instruction files a session loads, in the order they enter context.
 * existing: every instruction file that exists (absolute paths, plus MANAGED and USER when present).
 * touched: files the agent reads or edits during the session, in order; they pull in subdirectory files on demand.
 */
export function loadOrder(cwd: string, existing: string[], touched: string[] = []): string[] {
  // TODO: MANAGED, then USER (when they exist).
  // Then for each ancestor of cwd, root first: CLAUDE.md, .claude/CLAUDE.md, CLAUDE.local.md.
  // If no ancestor has any of those three, load each ancestor's AGENTS.md instead.
  // Then for each touched file below cwd: CLAUDE.md and CLAUDE.local.md in each directory between cwd (exclusive)
  // and the file's directory (inclusive). Only files that exist; never the same file twice.
  throw new Error("Not implemented: loadOrder");
}

export type Stance = "require" | "forbid" | "allow";

export interface Statement {
  source: string;
  topic: string;
  stance: Stance;
}

export interface PolicyProblem {
  kind: "relaxation" | "conflict";
  topic: string;
  /** The later statement that was refused. */
  source: string;
  /** The earlier statement that still stands. */
  overrides: string;
}

/**
 * The team's precedence rule on top of load order: a later (more specific) file may add or tighten a rule, never relax it.
 * - The first statement on a topic sets it.
 * - A later "require" or "forbid" replaces an "allow" (tightening).
 * - A later "allow" after "require" or "forbid" is a relaxation: refused, the earlier one stands.
 * - A later "require" after "forbid", or "forbid" after "require", is a conflict: refused, the earlier one stands.
 * - Repeating the same stance changes nothing.
 */
export function effectivePolicy(statements: Statement[]): { policy: Record<string, { stance: Stance; source: string }>; problems: PolicyProblem[] } {
  // TODO: apply the rules above in order and collect a PolicyProblem for every refused statement.
  throw new Error("Not implemented: effectivePolicy");
}
