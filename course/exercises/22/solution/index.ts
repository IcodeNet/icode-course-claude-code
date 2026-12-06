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
  const out: AddedLine[] = [];
  let file: string | null = null;
  let line = 0;
  for (const text of diff.split(/\r?\n/)) {
    if (text.startsWith("+++ ")) {
      const target = text.slice(4).trim();
      file = target === "/dev/null" ? null : target.replace(/^b\//, "");
    } else if (text.startsWith("--- ") || text.startsWith("diff ") || text.startsWith("index ")) continue;
    else if (text.startsWith("@@")) line = Number(/\+(\d+)/.exec(text)?.[1] ?? 0);
    else if (!file) continue;
    else if (text.startsWith("+")) out.push({ file, line: line++, text: text.slice(1) });
    else if (text.startsWith(" ")) line++;
  }
  return out;
}

const RULES: { rule: string; pattern: RegExp; group?: number }[] = [
  { rule: "private-key", pattern: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { rule: "aws-access-key", pattern: /\bAKIA[0-9A-Z]{16}\b/ },
  { rule: "github-token", pattern: /\bgh[pousr]_[A-Za-z0-9]{36,}\b/ },
  { rule: "connection-string", pattern: /AccountKey=[A-Za-z0-9+/=]{20,}/ },
  { rule: "password-in-url", pattern: /[a-z][a-z0-9+.-]*:\/\/[^\s:@/]+:([^\s@/]+)@/i, group: 1 },
  { rule: "assignment", pattern: /(?:api[_-]?key|secret|password|passwd|token)["']?\s*[:=]\s*["']?([^\s"'`,;]{8,})/i, group: 1 },
];

/** Values that are clearly not secrets: placeholders and references to where the real secret lives. */
export function isPlaceholder(value: string): boolean {
  return /^(<[^>]*>|\$\{.*|process\.env\..*|os\.environ.*|changeme|example.*|your[_-].*|x{4,}|\*{4,})$/i.test(value);
}

/** Every rule that matches one line, in RULES order. "match" is the secret itself (for assignments and URLs, the value). */
export function scanLine(text: string): Hit[] {
  const hits: Hit[] = [];
  for (const { rule, pattern, group } of RULES) {
    const m = pattern.exec(text);
    if (!m) continue;
    const match = group ? m[group] : m[0];
    if (isPlaceholder(match)) continue;
    hits.push({ rule, match });
  }
  return hits;
}

const mask = (secret: string) => secret.slice(0, 4) + "…";

/** Findings for a whole diff: one per hit on an added line, plus "env-file" (line 0, empty preview) once for any .env file
 * that gains lines. ".env.example" and other files ending ".example" are fine. */
export function scanDiff(diff: string): Finding[] {
  const findings: Finding[] = [];
  const envFiles = new Set<string>();
  for (const added of addedLines(diff)) {
    const base = added.file.split("/").pop() ?? "";
    if (/^\.env(\..+)?$/.test(base) && !base.endsWith(".example") && !envFiles.has(added.file)) {
      envFiles.add(added.file);
      findings.push({ file: added.file, line: 0, rule: "env-file", preview: "" });
    }
    for (const hit of scanLine(added.text)) findings.push({ file: added.file, line: added.line, rule: hit.rule, preview: mask(hit.match) });
  }
  return findings;
}
