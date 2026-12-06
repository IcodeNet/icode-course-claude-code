# Skills: packaged instructions

## Concept

Some instructions are needed in every session: the stop switch, the protected files. Others are a procedure you need once a week: writing release notes, reviewing a pull request the team's way, preparing a handoff note. Putting the weekly procedures in `CLAUDE.md` makes every session pay for them.

A **skill** packages a procedure into a folder with a `SKILL.md` file:

```md filename=.claude/skills/release-notes/SKILL.md
---
name: release-notes
description: Write release notes from merged pull requests since the last tag
when_to_use: When someone asks for a changelog or release summary
---

# Release notes

1. List merged pull requests since the last tag.
2. Group them by area; one line each, present tense.
3. Link each line to its pull request.
```

Only the short description sits in the session's context. The body loads when the skill is used, either because Claude judges it relevant or because someone types `/release-notes`.

Why a senior engineer cares: skills are how a team's way of working becomes reusable without bloating every session. The description is the only part the model sees up front, so writing it well is the difference between a skill that is used and one that sits unused.

## Theory

**Where skills live.** Project skills sit in `.claude/skills/<name>/SKILL.md` and travel with the repository; personal skills sit in `~/.claude/skills/<name>/SKILL.md`; plugins can bring more. A skill folder can also hold supporting files (templates, reference notes, scripts) that the body points to and that load only when needed.

**The frontmatter.** Start it on the very first line with `---`: the skills docs say Claude Code reads the frontmatter only when the opening `---` is the file's first line. The fields this step uses:

| Field | Purpose |
| --- | --- |
| `name` | The `/` command name. Defaults to the folder name |
| `description` | What the skill does and when to use it. Claude uses it to decide when to apply the skill |
| `when_to_use` | Extra trigger phrases or example requests |
| `disable-model-invocation` | `true` means only a person can run it, with `/name` |

The skills docs say a field Claude Code doesn't recognise is ignored without an error, so check field names: a misspelt one does nothing and nothing tells you.

Source: [Extend Claude with skills](https://code.claude.com/docs/en/skills).

**Progressive loading.** The listing of skill descriptions is cheap; each skill's full body costs context only when it runs. That is why long reference material belongs in a skill, not in `CLAUDE.md`. The combined description and `when_to_use` text is cut off at 1,536 characters in the listing, so put the main use case first.

Source: [Extend Claude with skills](https://code.claude.com/docs/en/skills).

**Who may run it.** A skill that does something with side effects a person should choose (deploying, publishing, sending a message) should set `disable-model-invocation: true`. The model then never sees it in the listing and cannot start it on its own; a person runs it deliberately. This is one of the simplest owner gates you can build.

**The description is a routing signal.** The model decides from the description and the request. The router you write today is a deliberately crude, deterministic stand-in (shared words of four or more letters), not how Claude chooses. It still teaches the right lesson: a description that names the task and the words people use for it gets picked; a vague one ("helpful utilities") never does.

## Check questions

```question
prompt: Harbour Analytics has a 300-line guide to its data-quality checks. Most sessions never need it. Where should it go?
options:
  - In CLAUDE.md, so the agent always knows it
  - In a skill whose description says when to use it, with the guide as the body or a supporting file
  - In a code comment
answer: In a skill whose description says when to use it, with the guide as the body or a supporting file
explanation: >-
  CLAUDE.md content loads in every session. A skill's body loads only when it is used, so long, occasional material
  costs almost nothing until it is needed.
```

```question
prompt: A `deploy-site` skill pushes the reporting site to production. What frontmatter setting should it have, and why?
answer: >-
  disable-model-invocation: true. Deploying is a side effect a person should choose; with this setting the model cannot
  start the skill by itself and only a person runs it with /deploy-site.
explanation: >-
  Skills with consequences should be pulled by a person, not pushed by the model's judgement. Read-only and drafting
  skills can stay model-invocable.
```

```question
prompt: "A teammate's skill never gets used. Its frontmatter starts on line 2, after a blank line. What is happening?"
answer: >-
  Claude Code reads frontmatter only when the opening --- is the first line, so the skill has no description in the
  listing and the model has nothing to route on. Removing the blank line fixes it.
explanation: >-
  Small format rules decide whether a skill exists for the model at all. A parser that reports "no frontmatter" in CI
  catches this before anyone wonders why the skill is ignored.
```

## Hands-on

Implement the **skill router** in `index.ts`:

- `parseSkill(text, folder)`: frontmatter only when line 1 is exactly `---`, ending at the next `---` line. Read `name` (default: the folder), `description`, `when_to_use` and `disable-model-invocation` (`"true"` makes `modelInvocable` false). Remove surrounding quotes from values; ignore unknown keys. `body` is the trimmed text after the frontmatter (the whole text when there is none). Problems: `No frontmatter: the opening --- must be the first line` and `Missing description: Claude cannot tell when to use this skill`.
- `skillListing(skills)`: one `- name: text` line per model-invocable skill, sorted by name. The text is the description, plus a space and `whenToUse` when present, cut to `LISTING_LIMIT` characters.
- `pickSkill(request, skills)`: the model-invocable skill whose listing text shares the most distinct words of four or more characters with the request (lower-cased, split on anything that is not a letter or digit). Ties go to the alphabetically first name; no shared word picks `null`.

## Recap and next

Skills keep occasional procedures out of every session, load on demand, and are routed by their description. Side-effecting skills are run by a person only. **Next:** step 2.2 hands work to subagents with clear briefs and runs them in parallel without collisions.
