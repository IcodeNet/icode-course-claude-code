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
  const note: Handoff = { date: "", done: [], inFlight: [], nextStep: [], waiting: [] };
  let current: keyof typeof SECTIONS | null = null;
  for (const line of markdown.split(/\r?\n/)) {
    const title = /^# Handoff (\d{4}-\d{2}-\d{2})\s*$/.exec(line);
    if (title) note.date = title[1];
    if (line.startsWith("## ")) {
      const name = line.slice(3).trim().toLowerCase();
      current = (Object.keys(SECTIONS) as (keyof typeof SECTIONS)[]).find((k) => SECTIONS[k].toLowerCase() === name) ?? null;
    } else if (current && /^\s*[-*] /.test(line)) {
      const item = line.replace(/^\s*[-*] /, "").trim();
      if (item !== "(none)") note[current].push(item);
    }
  }
  return note;
}

const EVIDENCE = /\b[0-9a-f]{7,40}\b|#\d+|https?:\/\//;
const NAMED = /#\d+|`[^`]+`/;

/**
 * What makes a handoff note unusable by the next session, in this order:
 * "Missing date: the title is '# Handoff YYYY-MM-DD'";
 * "Done item has no evidence: <item>" (needs a commit SHA, #number or link);
 * "In-flight item names no branch, PR or agent: <item>" (needs a #number or a `code` name);
 * "No next step" or "More than one next step: pick the one that comes first" or
 * "Next step is not exact: name the branch, PR, file or command" (needs a #number or a `code` name).
 */
export function validateHandoff(note: Handoff): string[] {
  const problems: string[] = [];
  if (!note.date) problems.push("Missing date: the title is '# Handoff YYYY-MM-DD'");
  for (const item of note.done) if (!EVIDENCE.test(item)) problems.push(`Done item has no evidence: ${item}`);
  for (const item of note.inFlight) if (!NAMED.test(item)) problems.push(`In-flight item names no branch, PR or agent: ${item}`);
  if (note.nextStep.length === 0) problems.push("No next step");
  else if (note.nextStep.length > 1) problems.push("More than one next step: pick the one that comes first");
  else if (!NAMED.test(note.nextStep[0])) problems.push("Next step is not exact: name the branch, PR, file or command");
  return problems;
}

/** Write a note in the standard shape. An empty section gets "- (none)". The text ends with a newline. */
export function renderHandoff(note: Handoff): string {
  const lines = [`# Handoff ${note.date}`];
  for (const key of Object.keys(SECTIONS) as (keyof typeof SECTIONS)[]) {
    lines.push("", `## ${SECTIONS[key]}`);
    const items = note[key].length ? note[key] : ["(none)"];
    for (const item of items) lines.push(`- ${item}`);
  }
  return lines.join("\n") + "\n";
}
