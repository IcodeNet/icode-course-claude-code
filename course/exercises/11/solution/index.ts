/** What a subagent is handed. It starts with a fresh context, so the brief is everything it knows about the task. */
export interface Brief {
  id: string;
  /** One sentence: the outcome wanted. */
  goal: string;
  /** Its own branch. Never the default branch. */
  branch: string;
  /** The files or folders (ending in "/") it may change. */
  files: string[];
  /** Checks that say it is finished, such as "npm test passes". */
  doneWhen: string[];
}

export interface Waiting {
  id: string;
  reason: string;
}

export const DEFAULT_BRANCHES = ["main", "master"];

/** Everything wrong with a brief, in this order: goal, branch, default branch, files, done-when. */
export function validateBrief(brief: Brief): string[] {
  const problems: string[] = [];
  if (!brief.goal.trim()) problems.push("Missing goal");
  if (!brief.branch.trim()) problems.push("Missing branch");
  else if (DEFAULT_BRANCHES.includes(brief.branch)) problems.push(`Branch must not be the default branch: ${brief.branch}`);
  if (brief.files.length === 0) problems.push("No files: a brief names the files it may change");
  if (brief.doneWhen.length === 0) problems.push("No done-when: a brief says how to tell it is finished");
  return problems;
}

const touches = (a: string, b: string) => a === b || (a.endsWith("/") && b.startsWith(a)) || (b.endsWith("/") && a.startsWith(b));

/** True when two file lists could change the same file: the same path, or a folder that contains the other. */
export function overlaps(a: string[], b: string[]): boolean {
  return a.some((x) => b.some((y) => touches(x, y)));
}

/**
 * Fill free agent slots from the queue, in priority order. For each queued brief, the first reason that applies keeps it
 * waiting: "invalid brief: <first problem>", "branch in use by <id>", "overlaps <id>", "no free slot".
 * Running agents and those started in this call both count for branches, overlaps and slots.
 */
export function fillSlots(running: Brief[], queue: Brief[], cap: number): { start: string[]; waiting: Waiting[] } {
  const busy = [...running];
  const start: string[] = [];
  const waiting: Waiting[] = [];
  for (const brief of queue) {
    const problems = validateBrief(brief);
    const sameBranch = busy.find((b) => b.branch === brief.branch);
    const clash = busy.find((b) => overlaps(b.files, brief.files));
    if (problems.length) waiting.push({ id: brief.id, reason: `invalid brief: ${problems[0]}` });
    else if (sameBranch) waiting.push({ id: brief.id, reason: `branch in use by ${sameBranch.id}` });
    else if (clash) waiting.push({ id: brief.id, reason: `overlaps ${clash.id}` });
    else if (busy.length >= cap) waiting.push({ id: brief.id, reason: "no free slot" });
    else {
      busy.push(brief);
      start.push(brief.id);
    }
  }
  return { start, waiting };
}
