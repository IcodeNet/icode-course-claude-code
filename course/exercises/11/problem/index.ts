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
  // TODO: "Missing goal", "Missing branch", "Branch must not be the default branch: <branch>",
  // "No files: a brief names the files it may change", "No done-when: a brief says how to tell it is finished".
  throw new Error("Not implemented: validateBrief");
}

/** True when two file lists could change the same file: the same path, or a folder that contains the other. */
export function overlaps(a: string[], b: string[]): boolean {
  // TODO: compare every pair; a folder ends with "/" and contains every path that starts with it.
  throw new Error("Not implemented: overlaps");
}

/**
 * Fill free agent slots from the queue, in priority order. For each queued brief, the first reason that applies keeps it
 * waiting: "invalid brief: <first problem>", "branch in use by <id>", "overlaps <id>", "no free slot".
 * Running agents and those started in this call both count for branches, overlaps and slots.
 */
export function fillSlots(running: Brief[], queue: Brief[], cap: number): { start: string[]; waiting: Waiting[] } {
  // TODO: walk the queue in order; start a brief only when none of the reasons applies.
  throw new Error("Not implemented: fillSlots");
}
