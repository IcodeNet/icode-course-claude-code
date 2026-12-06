export interface Handoff {
  /** From the title "# Handoff YYYY-MM-DD"; empty when missing. */
  date: string;
  done: string[];
  inFlight: string[];
  nextStep: string[];
  waiting: string[];
}

/** Section headings, compared ignoring case. */
export const SECTIONS = { done: "Done", inFlight: "In flight", nextStep: "Next step", waiting: "Waiting on the owner" } as const;

/** Read a handoff note: the date from the title, and the "- " bullets under each known "## " section ("- (none)" adds nothing). */
export function parseHandoff(markdown: string): Handoff {
  // TODO: a title line "# Handoff YYYY-MM-DD" sets the date; "## <name>" switches section (unknown names: ignore
  // bullets until the next known one); "- item" or "* item" lines add to the current section.
  throw new Error("Not implemented: parseHandoff");
}

/**
 * What makes a handoff note unusable by the next session, in this order:
 * "Missing date: the title is '# Handoff YYYY-MM-DD'";
 * "Done item has no evidence: <item>" (needs a commit SHA, #number or link);
 * "In-flight item names no branch, PR or agent: <item>" (needs a #number or a `code` name);
 * "No next step" or "More than one next step: pick the one that comes first" or
 * "Next step is not exact: name the branch, PR, file or command" (needs a #number or a `code` name).
 */
export function validateHandoff(note: Handoff): string[] {
  // TODO: a commit SHA is 7 to 40 lower-case hex characters standing alone as a word.
  throw new Error("Not implemented: validateHandoff");
}

/** Write a note in the standard shape. An empty section gets "- (none)". The text ends with a newline. */
export function renderHandoff(note: Handoff): string {
  // TODO: "# Handoff <date>", then for each section in SECTIONS order: blank line, "## <heading>", its bullets.
  throw new Error("Not implemented: renderHandoff");
}
