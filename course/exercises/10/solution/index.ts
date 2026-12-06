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
  const lines = text.split(/\r?\n/);
  const fields: Record<string, string> = {};
  let body = text;
  const problems: string[] = [];
  const end = lines[0] === "---" ? lines.indexOf("---", 1) : -1;
  if (end > 0) {
    for (const line of lines.slice(1, end)) {
      const m = /^([A-Za-z_-]+):\s*(.*)$/.exec(line);
      if (m) fields[m[1]] = m[2].trim().replace(/^(["'])(.*)\1$/, "$2");
    }
    body = lines.slice(end + 1).join("\n");
  } else problems.push("No frontmatter: the opening --- must be the first line");
  const description = fields.description ?? "";
  if (!description) problems.push("Missing description: Claude cannot tell when to use this skill");
  return {
    name: fields.name || folder,
    description,
    whenToUse: fields.when_to_use ?? "",
    modelInvocable: fields["disable-model-invocation"] !== "true",
    body: body.trim(),
    problems,
  };
}

const listingText = (s: Skill) => (s.whenToUse ? `${s.description} ${s.whenToUse}` : s.description).slice(0, LISTING_LIMIT);

/** What the model sees before any skill loads: "- name: text" per model-invocable skill, sorted by name. */
export function skillListing(skills: Skill[]): string {
  return skills
    .filter((s) => s.modelInvocable)
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((s) => `- ${s.name}: ${listingText(s)}`)
    .join("\n");
}

const words = (text: string) => new Set(text.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 4));

/**
 * A deterministic stand-in for the model's choice: score each model-invocable skill by how many distinct words of four
 * or more letters from the request appear in its listing text. Highest score wins; ties go to the name first in
 * alphabetical order; a best score of 0 picks nothing.
 */
export function pickSkill(request: string, skills: Skill[]): string | null {
  const asked = words(request);
  let best: { name: string; score: number } | null = null;
  for (const s of skills.filter((k) => k.modelInvocable)) {
    const offered = words(listingText(s));
    const score = [...asked].filter((w) => offered.has(w)).length;
    if (score === 0) continue;
    if (!best || score > best.score || (score === best.score && s.name.localeCompare(best.name) < 0)) best = { name: s.name, score };
  }
  return best?.name ?? null;
}
