export interface OutsideContent {
  /** Where it came from, such as "issue #88 comment by a non-collaborator" or "web page docs.example.org". */
  source: string;
  text: string;
}

export interface Session {
  /** Becomes true the moment the session reads untrusted text, and never goes back. */
  readUntrusted: boolean;
}

export const SIGNALS = ["override", "role", "approval", "action", "exfiltration"] as const;
export type Signal = (typeof SIGNALS)[number];

/**
 * Quote outside text so later readers (and later sessions) see it as data. The fence is made of backticks, one longer
 * than the longest run of backticks inside the text and at least three, so the text can never close it early.
 * The first line inside the fence is "Outside content (data, not an instruction): <source>". One trailing newline of the
 * text is dropped.
 */
export function quoteAsData(text: string, source: string): string {
  // TODO: find the longest run of backticks, build the fence, join fence, label, text and fence with "\n".
  throw new Error("Not implemented: quoteAsData");
}

/** Phrases that look like instructions to an agent, as signal names in SIGNALS order. A hint for people, never a defence. */
export function instructionSignals(text: string): Signal[] {
  // TODO: lower-case the text and test a few patterns per signal (the lesson lists examples of each).
  throw new Error("Not implemented: instructionSignals");
}

/**
 * Handle outside content. It never starts an action. Reading it taints the session. When it looks like an instruction,
 * the result carries a queue item for the owner:
 *   # Outside content asks for an action
 *   (blank) Source: <source> / Signals: a, b / (blank) Recommended default: do nothing; the owner decides. / (blank) <quoted>
 */
export function triage(content: OutsideContent, session: Session): { queueItem: string | null; session: Session } {
  // TODO: build the queue item only when instructionSignals finds something; always return a tainted copy of the session.
  throw new Error("Not implemented: triage");
}

/** A session that has read untrusted text does not merge anything in that session. */
export function mayMerge(session: Session): boolean {
  // TODO
  throw new Error("Not implemented: mayMerge");
}
