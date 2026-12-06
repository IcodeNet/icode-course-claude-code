export interface Section {
  /** Heading text without "## " and without a leading number such as "1. " or "2) ". */
  title: string;
  /** 1-based line number of the heading. */
  line: number;
  /** The lines after the heading, up to the next level-2 heading, joined with "\n" and trimmed. */
  body: string;
}

export interface Problem {
  level: "error" | "warning";
  line: number;
  message: string;
}

/** Sections every AGENTS.md in the kit must have. A section matches when its title contains the name, ignoring case. */
export const REQUIRED_SECTIONS = ["Stop switch", "Start of every session", "Rules", "End of every session", "Protected files"];

/** Claude Code's guidance: keep each instruction file short. Longer files cost context and are followed less well. */
export const MAX_LINES = 200;

const FENCE = /^\s*(```|~~~)/;

/** Level-2 headings ("## ") outside fenced code blocks. */
export function parseSections(markdown: string): Section[] {
  const lines = markdown.split(/\r?\n/);
  const sections: Section[] = [];
  let inFence = false;
  let current: { title: string; line: number; body: string[] } | null = null;
  const close = () => {
    if (current) sections.push({ title: current.title, line: current.line, body: current.body.join("\n").trim() });
  };
  lines.forEach((text, i) => {
    if (FENCE.test(text)) inFence = !inFence;
    const heading = !inFence && /^## (?!#)/.test(text);
    if (heading) {
      close();
      const title = text.slice(3).trim().replace(/^\d+[.)]\s*/, "");
      current = { title, line: i + 1, body: [] };
    } else if (current) current.body.push(text);
  });
  close();
  return sections;
}

/** Errors: a required section missing or empty, a section title used twice. Warning: a file longer than MAX_LINES. */
export function lintAgentsMd(markdown: string, required: string[] = REQUIRED_SECTIONS): Problem[] {
  const sections = parseSections(markdown);
  const problems: Problem[] = [];
  for (const name of required) {
    const found = sections.find((s) => s.title.toLowerCase().includes(name.toLowerCase()));
    if (!found) problems.push({ level: "error", line: 1, message: `Missing section: ${name}` });
    else if (found.body === "") problems.push({ level: "error", line: found.line, message: `Empty section: ${found.title}` });
  }
  const seen = new Map<string, number>();
  for (const s of sections) {
    const key = s.title.toLowerCase();
    if (seen.has(key)) problems.push({ level: "error", line: s.line, message: `Duplicate section: ${s.title} (first at line ${seen.get(key)})` });
    else seen.set(key, s.line);
  }
  const count = markdown.split(/\r?\n/).length;
  if (count > MAX_LINES)
    problems.push({ level: "warning", line: MAX_LINES + 1, message: `File has ${count} lines; keep it under ${MAX_LINES} and move detail into rules files` });
  return problems.sort((a, b) => a.line - b.line);
}

/** `@path` imports, in order, skipping fenced code blocks and `code spans`. An import starts a line or follows whitespace. */
export function findImports(markdown: string): string[] {
  const imports: string[] = [];
  let inFence = false;
  for (const raw of markdown.split(/\r?\n/)) {
    if (FENCE.test(raw)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const text = raw.replace(/`[^`]*`/g, " ");
    for (const m of text.matchAll(/(?:^|\s)@([^\s`]+)/g)) imports.push(m[1]);
  }
  return imports;
}
