/** The exact steps a piece of work goes through, lowest first. */
export const LADDER = ["planned", "in-progress", "committed-locally", "on-origin", "ci-verified", "reviewed", "merged", "e2e-verified", "complete"] as const;
export type Level = (typeof LADDER)[number];

/** The artefacts someone else can check. Every field is optional; which ones a claim needs depends on its level. */
export interface Evidence {
  branch?: string;
  /** The commit the claim is about (a 7 to 40 character hex SHA). */
  commit?: string;
  /** Pull request URL or number. */
  pr?: string;
  /** The CI run, and the commit it ran on. */
  ci?: { run: string; sha: string; conclusion: "success" | "failure" | "cancelled" };
  /** Who wrote the change, and who reviewed it. */
  author?: string;
  reviewer?: string;
  /** The commit on the default branch after merging. */
  mergedCommit?: string;
  /** Where it was seen working, such as "report page shows the CSV button on staging". */
  observed?: string;
  /** The progress entry that records it. */
  progressNote?: string;
}

export interface Entry {
  item: string;
  level: Level;
  evidence: Evidence;
}

/** 0 for "planned" up to 8 for "complete"; throws "Unknown level: <x>" for anything else. */
export function rank(level: string): number {
  // TODO: the index in LADDER.
  throw new Error("Not implemented: rank");
}

/**
 * What is missing for a claim at this level, cumulatively (a level needs everything the levels below it need):
 * in-progress: branch · committed-locally: commit (a hex SHA) · on-origin: pr ·
 * ci-verified: ci on the same commit, with conclusion success · reviewed: reviewer, different from author (author required) ·
 * merged: mergedCommit · e2e-verified: observed · complete: progressNote.
 */
export function missingFor(level: Level, e: Evidence): string[] {
  // TODO: names, in ladder order: "branch", "commit", "pr", then for CI exactly one of "ci", "ci on this commit",
  // "green ci"; then "author" and/or "reviewer" or "independent reviewer"; "mergedCommit", "observed", "progressNote".
  throw new Error("Not implemented: missingFor");
}

/** The highest level whose requirements the evidence meets. */
export function supportedLevel(e: Evidence): Level {
  // TODO: climb the ladder until a level has something missing.
  throw new Error("Not implemented: supportedLevel");
}

/** "ok" when the claim is supported; otherwise "<item>: claims <level>, evidence supports <supported> (missing: a, b)". */
export function checkClaim(entry: Entry): string {
  // TODO: use missingFor and supportedLevel.
  throw new Error("Not implemented: checkClaim");
}
