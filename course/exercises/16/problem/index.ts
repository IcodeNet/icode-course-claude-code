export type Severity = "blocking" | "should-fix" | "nit";

export interface Finding {
  severity: Severity;
  text: string;
  resolved: boolean;
}

export interface Review {
  reviewer: string;
  /** The commit the reviewer read. */
  commit: string;
  verdict: "READY" | "CHANGES" | "NONE";
  findings: Finding[];
}

export interface PullRequest {
  author: string;
  headSha: string;
  linesChanged: number;
  filesChanged: number;
  touchesProtected: boolean;
}

export interface CiRun {
  sha: string;
  conclusion: "success" | "failure" | "cancelled" | "in_progress";
}

export const LIMITS = { maxLines: 400, maxFiles: 15 };

/**
 * Read a review comment:
 *   Reviewer: <name>      Commit: <sha>      Verdict: READY | CHANGES
 *   - [blocking] text     - [should-fix] text     - [nit] text     (a finding ending "(resolved)" is resolved)
 * A finding with any other tag counts as blocking: an unclear finding must not slip through. A missing verdict is "NONE".
 */
export function parseReview(text: string): Review {
  // TODO: read the three fields (case-insensitive names, at the start of a line) and every "- [tag] text" line.
  throw new Error("Not implemented: parseReview");
}

/**
 * Decide whether an agent may merge. Every reason that applies is listed, in this order:
 * self-review, stale review, verdict, open blocking findings, CI commit or result, size, protected files.
 * Open should-fix findings never block; they come back as follow-ups.
 */
export function mergeGate(pr: PullRequest, review: Review, ci: CiRun, limits = LIMITS): { merge: boolean; reasons: string[]; followUps: string[] } {
  // TODO: reasons, exactly as the tests expect:
  // "review by the author does not count", "review is for <commit>, head is <sha>", "verdict is <v>, not READY",
  // "N open blocking finding(s)", "CI ran on <sha>, head is <sha>" or "CI is <conclusion>",
  // "too large: N lines in M files; split it", "touches protected files: the owner merges".
  throw new Error("Not implemented: mergeGate");
}
