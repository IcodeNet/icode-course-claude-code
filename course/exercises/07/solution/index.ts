/** Files only the owner may merge changes to. An agent may propose a change to them; it never merges one. */
export const PROTECTED = ["AGENTS.md", "CLAUDE.md", "SECURITY.md", "rules/", "prompts/", ".claude/", ".github/", "package.json", "**/*.pem"];

export interface PlannedPr {
  paths: string[];
  /** "owner": a person merges. "after-review": an agent may merge once an independent review says ready and CI is green. */
  mergedBy: "owner" | "after-review";
}

/**
 * Does a repository path match a pattern?
 * - "rules/" (ends with "/"): anything inside that folder.
 * - A pattern with "*": "*" matches within one path segment, "**" then "/" matches any number of folders (including none).
 * - Anything else: the exact path. Patterns are relative to the repository root.
 */
export function matches(path: string, pattern: string): boolean {
  if (pattern.endsWith("/")) return path.startsWith(pattern);
  if (!pattern.includes("*")) return path === pattern;
  let source = "";
  for (let i = 0; i < pattern.length; i++) {
    if (pattern.startsWith("**/", i)) {
      source += "(?:.*/)?";
      i += 2;
    } else if (pattern[i] === "*") source += "[^/]*";
    else source += pattern[i].replace(/[.+?^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp("^" + source + "$").test(path);
}

/** Split changed paths into protected and ordinary, keeping their order. */
export function classifyChange(paths: string[], patterns: string[] = PROTECTED): { protected: string[]; ordinary: string[] } {
  const prot = paths.filter((p) => patterns.some((pat) => matches(p, pat)));
  return { protected: prot, ordinary: paths.filter((p) => !prot.includes(p)) };
}

/**
 * Plan the pull requests for a change. A change that mixes protected and ordinary files becomes two PRs, ordinary first,
 * so the owner's review of the protected part never holds up the rest. An empty change plans nothing.
 */
export function planPullRequests(paths: string[], patterns: string[] = PROTECTED): PlannedPr[] {
  const { protected: prot, ordinary } = classifyChange(paths, patterns);
  const plan: PlannedPr[] = [];
  if (ordinary.length) plan.push({ paths: ordinary, mergedBy: "after-review" });
  if (prot.length) plan.push({ paths: prot, mergedBy: "owner" });
  return plan;
}
