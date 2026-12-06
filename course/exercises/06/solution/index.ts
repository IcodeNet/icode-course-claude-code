export const MANAGED = "/etc/claude-code/CLAUDE.md";
export const USER = "~/.claude/CLAUDE.md";

/** Directories from the filesystem root down to dir: "/repo/app" gives ["/", "/repo", "/repo/app"]. */
export function ancestors(dir: string): string[] {
  const parts = dir.split("/").filter(Boolean);
  return ["/", ...parts.map((_, i) => "/" + parts.slice(0, i + 1).join("/"))];
}

const join = (dir: string, name: string) => (dir === "/" ? "/" + name : dir + "/" + name);

/**
 * The instruction files a session loads, in the order they enter context.
 * existing: every instruction file that exists (absolute paths, plus MANAGED and USER when present).
 * touched: files the agent reads or edits during the session, in order; they pull in subdirectory files on demand.
 */
export function loadOrder(cwd: string, existing: string[], touched: string[] = []): string[] {
  const has = new Set(existing);
  const order: string[] = [];
  const add = (path: string) => {
    if (has.has(path) && !order.includes(path)) order.push(path);
  };
  add(MANAGED);
  add(USER);
  const claudeNames = ["CLAUDE.md", ".claude/CLAUDE.md", "CLAUDE.local.md"];
  const dirs = ancestors(cwd);
  const anyClaude = dirs.some((d) => claudeNames.some((n) => has.has(join(d, n))));
  for (const d of dirs) {
    if (anyClaude) claudeNames.forEach((n) => add(join(d, n)));
    else add(join(d, "AGENTS.md"));
  }
  for (const file of touched) {
    const dir = file.slice(0, file.lastIndexOf("/")) || "/";
    if (!dir.startsWith(cwd + "/")) continue;
    for (const d of ancestors(dir).filter((a) => a.length > cwd.length)) {
      add(join(d, "CLAUDE.md"));
      add(join(d, "CLAUDE.local.md"));
    }
  }
  return order;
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
  const policy: Record<string, { stance: Stance; source: string }> = {};
  const problems: PolicyProblem[] = [];
  for (const s of statements) {
    const current = policy[s.topic];
    if (!current) {
      policy[s.topic] = { stance: s.stance, source: s.source };
      continue;
    }
    if (current.stance === s.stance) continue;
    if (current.stance === "allow") policy[s.topic] = { stance: s.stance, source: s.source };
    else if (s.stance === "allow") problems.push({ kind: "relaxation", topic: s.topic, source: s.source, overrides: current.source });
    else problems.push({ kind: "conflict", topic: s.topic, source: s.source, overrides: current.source });
  }
  return { policy, problems };
}
