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
  const field = (name: string) => new RegExp(`^${name}:\\s*(.+)$`, "im").exec(text)?.[1].trim() ?? "";
  const verdictText = field("Verdict").toUpperCase();
  const verdict = verdictText === "READY" || verdictText === "CHANGES" ? verdictText : "NONE";
  const findings: Finding[] = [];
  for (const m of text.matchAll(/^\s*[-*]\s*\[([^\]]+)\]\s*(.+)$/gm)) {
    const tag = m[1].trim().toLowerCase();
    const severity: Severity = tag === "should-fix" || tag === "nit" ? tag : "blocking";
    let body = m[2].trim();
    const resolved = /\(resolved\)$/i.test(body);
    if (resolved) body = body.replace(/\s*\(resolved\)$/i, "");
    findings.push({ severity, text: body, resolved });
  }
  return { reviewer: field("Reviewer"), commit: field("Commit"), verdict, findings };
}

/**
 * Decide whether an agent may merge. Every reason that applies is listed, in this order:
 * self-review, stale review, verdict, open blocking findings, CI commit or result, size, protected files.
 * Open should-fix findings never block; they come back as follow-ups.
 */
export function mergeGate(pr: PullRequest, review: Review, ci: CiRun, limits = LIMITS): { merge: boolean; reasons: string[]; followUps: string[] } {
  const reasons: string[] = [];
  if (review.reviewer === pr.author) reasons.push("review by the author does not count");
  if (review.commit !== pr.headSha) reasons.push(`review is for ${review.commit || "no commit"}, head is ${pr.headSha}`);
  if (review.verdict !== "READY") reasons.push(`verdict is ${review.verdict}, not READY`);
  const blocking = review.findings.filter((f) => f.severity === "blocking" && !f.resolved).length;
  if (blocking) reasons.push(`${blocking} open blocking finding${blocking === 1 ? "" : "s"}`);
  if (ci.sha !== pr.headSha) reasons.push(`CI ran on ${ci.sha}, head is ${pr.headSha}`);
  else if (ci.conclusion !== "success") reasons.push(`CI is ${ci.conclusion}`);
  if (pr.linesChanged > limits.maxLines || pr.filesChanged > limits.maxFiles)
    reasons.push(`too large: ${pr.linesChanged} lines in ${pr.filesChanged} files; split it`);
  if (pr.touchesProtected) reasons.push("touches protected files: the owner merges");
  const followUps = review.findings.filter((f) => f.severity === "should-fix" && !f.resolved).map((f) => f.text);
  return { merge: reasons.length === 0, reasons, followUps };
}
