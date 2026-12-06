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
  // TODO: folder prefix, exact match, or turn the glob into a regular expression ("**" then "/" → "(?:.*/)?", "*" → "[^/]*",
  // and escape every other special character such as ".").
  throw new Error("Not implemented: matches");
}

/** Split changed paths into protected and ordinary, keeping their order. */
export function classifyChange(paths: string[], patterns: string[] = PROTECTED): { protected: string[]; ordinary: string[] } {
  // TODO: a path is protected when any pattern matches it.
  throw new Error("Not implemented: classifyChange");
}

/**
 * Plan the pull requests for a change. A change that mixes protected and ordinary files becomes two PRs, ordinary first,
 * so the owner's review of the protected part never holds up the rest. An empty change plans nothing.
 */
export function planPullRequests(paths: string[], patterns: string[] = PROTECTED): PlannedPr[] {
  // TODO: one PlannedPr per non-empty group: ordinary ("after-review") first, then protected ("owner").
  throw new Error("Not implemented: planPullRequests");
}
