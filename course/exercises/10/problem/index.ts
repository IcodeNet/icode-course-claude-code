export interface Skill {
  /** From the frontmatter, or the folder name when the frontmatter has none. */
  name: string;
  description: string;
  /** Optional extra trigger text ("when_to_use" in the frontmatter). */
  whenToUse: string;
  /** False when the frontmatter says "disable-model-invocation: true": only a person can run it, with /name. */
  modelInvocable: boolean;
  /** The Markdown after the frontmatter, trimmed. It loads only when the skill is used. */
  body: string;
  problems: string[];
}

/** The listing truncates each skill's combined description and when_to_use text at this many characters. */
export const LISTING_LIMIT = 1536;

/**
 * Read a SKILL.md. The frontmatter counts only when "---" is the very first line; it ends at the next "---" line.
 * Each frontmatter line is "key: value"; surrounding quotes on the value are removed; unknown keys are ignored.
 */
export function parseSkill(text: string, folder: string): Skill {
  // TODO: read name, description, when_to_use and disable-model-invocation from the frontmatter.
  // Problems: "No frontmatter: the opening --- must be the first line" and
  // "Missing description: Claude cannot tell when to use this skill".
  throw new Error("Not implemented: parseSkill");
}

/** What the model sees before any skill loads: "- name: text" per model-invocable skill, sorted by name. */
export function skillListing(skills: Skill[]): string {
  // TODO: text = description, plus " " + whenToUse when present, cut to LISTING_LIMIT characters. Skip skills the model cannot invoke.
  throw new Error("Not implemented: skillListing");
}

/**
 * A deterministic stand-in for the model's choice: score each model-invocable skill by how many distinct words of four
 * or more letters from the request appear in its listing text. Highest score wins; ties go to the name first in
 * alphabetical order; a best score of 0 picks nothing.
 */
export function pickSkill(request: string, skills: Skill[]): string | null {
  // TODO: lower-case, split on anything that is not a letter or digit, keep words of length >= 4, compare as sets.
  throw new Error("Not implemented: pickSkill");
}
