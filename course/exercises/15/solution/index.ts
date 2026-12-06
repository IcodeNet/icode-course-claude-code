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

const SHA = /^[0-9a-f]{7,40}$/;

/** 0 for "planned" up to 8 for "complete"; throws "Unknown level: <x>" for anything else. */
export function rank(level: string): number {
  const i = (LADDER as readonly string[]).indexOf(level);
  if (i < 0) throw new Error(`Unknown level: ${level}`);
  return i;
}

/**
 * What is missing for a claim at this level, cumulatively (a level needs everything the levels below it need):
 * in-progress: branch · committed-locally: commit (a hex SHA) · on-origin: pr ·
 * ci-verified: ci on the same commit, with conclusion success · reviewed: reviewer, different from author (author required) ·
 * merged: mergedCommit · e2e-verified: observed · complete: progressNote.
 */
export function missingFor(level: Level, e: Evidence): string[] {
  const r = rank(level);
  const missing: string[] = [];
  if (r >= 1 && !e.branch) missing.push("branch");
  if (r >= 2 && !(e.commit && SHA.test(e.commit))) missing.push("commit");
  if (r >= 3 && !e.pr) missing.push("pr");
  if (r >= 4) {
    if (!e.ci) missing.push("ci");
    else if (e.ci.sha !== e.commit) missing.push("ci on this commit");
    else if (e.ci.conclusion !== "success") missing.push("green ci");
  }
  if (r >= 5) {
    if (!e.author) missing.push("author");
    if (!e.reviewer) missing.push("reviewer");
    else if (e.reviewer === e.author) missing.push("independent reviewer");
  }
  if (r >= 6 && !e.mergedCommit) missing.push("mergedCommit");
  if (r >= 7 && !e.observed) missing.push("observed");
  if (r >= 8 && !e.progressNote) missing.push("progressNote");
  return missing;
}

/** The highest level whose requirements the evidence meets. */
export function supportedLevel(e: Evidence): Level {
  let best: Level = "planned";
  for (const level of LADDER) {
    if (missingFor(level, e).length > 0) break;
    best = level;
  }
  return best;
}

/** "ok" when the claim is supported; otherwise "<item>: claims <level>, evidence supports <supported> (missing: a, b)". */
export function checkClaim(entry: Entry): string {
  const missing = missingFor(entry.level, entry.evidence);
  if (missing.length === 0) return "ok";
  return `${entry.item}: claims ${entry.level}, evidence supports ${supportedLevel(entry.evidence)} (missing: ${missing.join(", ")})`;
}
