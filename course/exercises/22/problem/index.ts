export interface AddedLine {
  file: string;
  /** Line number in the new version of the file. */
  line: number;
  text: string;
}

export interface Hit {
  rule: string;
  match: string;
}

export interface Finding {
  file: string;
  line: number;
  rule: string;
  /** Never the secret itself: its first four characters and an ellipsis. */
  preview: string;
}

/**
 * The lines a unified diff adds. "+++ b/<path>" names the file ("+++ /dev/null" means it was deleted: skip it);
 * "@@ -a,b +c,d @@" says the next new-file line is c. Added lines start with "+", context lines with " "; both move the
 * new-file line on. Removed lines ("-") and "\ No newline at end of file" do not.
 */
export function addedLines(diff: string): AddedLine[] {
  // TODO: walk the diff line by line, tracking the current file and the next new-file line number.
  throw new Error("Not implemented: addedLines");
}

/** Values that are clearly not secrets: placeholders and references to where the real secret lives. */
export function isPlaceholder(value: string): boolean {
  return /^(<[^>]*>|\$\{.*|process\.env\..*|os\.environ.*|changeme|example.*|your[_-].*|x{4,}|\*{4,})$/i.test(value);
}

/** Every rule that matches one line, in RULES order. "match" is the secret itself (for assignments and URLs, the value). */
export function scanLine(text: string): Hit[] {
  // TODO: rules, in this order: private-key, aws-access-key, github-token, connection-string, password-in-url, assignment.
  // Skip a hit whose match isPlaceholder. The lesson lists what each rule looks for.
  throw new Error("Not implemented: scanLine");
}

/** Findings for a whole diff: one per hit on an added line, plus "env-file" (line 0, empty preview) once for any .env file
 * that gains lines. ".env.example" and other files ending ".example" are fine. */
export function scanDiff(diff: string): Finding[] {
  // TODO: combine addedLines and scanLine; the preview is the first four characters of the match and "…".
  throw new Error("Not implemented: scanDiff");
}
