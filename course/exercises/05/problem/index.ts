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

/** Level-2 headings ("## ") outside fenced code blocks. */
export function parseSections(markdown: string): Section[] {
  // TODO: walk the lines; toggle a flag on ``` or ~~~ fences; a line starting "## " (not "### ") outside a fence
  // starts a section. Strip a leading "1. " or "2) " from the title. Body = following lines, trimmed.
  throw new Error("Not implemented: parseSections");
}

/** Errors: a required section missing or empty, a section title used twice. Warning: a file longer than MAX_LINES. */
export function lintAgentsMd(markdown: string, required: string[] = REQUIRED_SECTIONS): Problem[] {
  // TODO: "Missing section: <name>" (line 1), "Empty section: <title>" (its line),
  // "Duplicate section: <title> (first at line N)" (titles compared ignoring case),
  // and a warning at line MAX_LINES + 1 when the file is longer than MAX_LINES lines. Sort by line.
  throw new Error("Not implemented: lintAgentsMd");
}

/** `@path` imports, in order, skipping fenced code blocks and `code spans`. An import starts a line or follows whitespace. */
export function findImports(markdown: string): string[] {
  // TODO: outside fences, blank out `code spans`, then collect every @path that starts a line or follows whitespace.
  // "mara@harbour.example" is not an import: the @ follows a letter.
  throw new Error("Not implemented: findImports");
}
