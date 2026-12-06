# What goes in AGENTS.md and CLAUDE.md

## Concept

Every Claude Code session starts with a fresh context window. Whatever the agent should know about your project before it reads a line of code, it learns from **instruction files** loaded at the start of the session: `CLAUDE.md` for Claude Code, and `AGENTS.md`, an open format that many coding agents read.

At Harbour Analytics, the team writes the rules once, in `AGENTS.md`, and keeps `CLAUDE.md` to one line that points at it:

```md filename=CLAUDE.md
Read and follow @AGENTS.md before doing anything else.
```

One source of truth, read by every agent, whatever tool it runs in.

Why a senior engineer cares: instruction files are the cheapest control you have over an agent, and the easiest to get wrong. A file that is too long gets followed less well; a file without a stop switch or a session routine leaves the agent guessing at exactly the moments that matter.

## Theory

**What goes in.** Write what the agent cannot see from the code: how to build and test, where the rules live, what "done" means, which actions need a person, and how to start and end a session. Leave out what the code already says and anything that changes weekly. A head-office `AGENTS.md` in this course has five sections:

| Section | Says |
| --- | --- |
| Stop switch | If `PAUSE` exists, stop and report; only the owner removes it |
| Start of every session | Read the rules, the open queue and the latest handoff; verify from the source before acting |
| Rules | The short version of the rules that are never relaxed, with the detail in `rules/core.md` |
| End of every session | Record finished items with evidence, update the queue, write a handoff with the exact next step |
| Protected files | Which files an agent may propose changes to but never merge |

**Keep it short.** Claude Code's documentation suggests keeping each `CLAUDE.md` under about 200 lines. Longer files cost context on every turn and are followed less reliably. Move detail into separate files: `rules/core.md` in the head office, or path-scoped files under `.claude/rules/`, which load only when Claude works with matching files.

Source: [How Claude remembers your project](https://code.claude.com/docs/en/memory).

**Imports.** A `CLAUDE.md` can pull in other files with `@path/to/file`. Relative paths resolve from the file that contains the import, imports can nest up to four hops, and an import inside a code span or a fenced code block is not an import, so `` `@README.md` `` mentions the file without loading it. Imports organise a file but do not save context: imported files load with the file that imports them.

Source: [How Claude remembers your project](https://code.claude.com/docs/en/memory).

**AGENTS.md and CLAUDE.md together.** Claude Code can read an `AGENTS.md` as the project's instructions when there is no `CLAUDE.md` or `CLAUDE.local.md` in the working directory or above it. When a `CLAUDE.md` exists, Claude Code reads that instead. Reading `AGENTS.md` directly also needs Claude Code v2.1.277 or later, and some sessions cannot do it at all. So the dependable pattern, which works in every case, is the one-line `CLAUDE.md` that imports `AGENTS.md`. Other agents read `AGENTS.md` directly.

Source: [How Claude remembers your project](https://code.claude.com/docs/en/memory).

**Contradictions.** If two instructions disagree, the agent may follow either. A linter cannot judge meaning, but it can catch the structural mistakes that lead there: a missing section, an empty one, the same heading twice, a file that has grown too long.

## Check questions

```question
prompt: Harbour Analytics' `CLAUDE.md` has grown to 450 lines of style rules, build notes and a history of past incidents. What is the best fix?
options:
  - Leave it; more context always helps
  - Keep the rules every session needs short in the main file and move detail into separate rules files, dropping history the agent does not need
  - Split it with @imports into five files, which halves the context it uses
answer: Keep the rules every session needs short in the main file and move detail into separate rules files, dropping history the agent does not need
explanation: >-
  Long instruction files cost context on every turn and are followed less reliably. Imports help organise, but
  imported files load together with the file that imports them, so they do not reduce the cost. Path-scoped rules and
  separate files read on demand do.
```

```question
prompt: "A `CLAUDE.md` contains the line: Never edit `@infra/prod.tf` without asking. Does Claude Code import `infra/prod.tf`?"
options:
  - Yes, every @ followed by a path is an import
  - No, import parsing skips code spans, and the path is inside backticks
answer: No, import parsing skips code spans, and the path is inside backticks
explanation: >-
  Wrapping a path in backticks keeps it literal. That is how you mention a file in an instruction without loading it
  into every session.
```

```question
prompt: Why does the team keep `CLAUDE.md` to one line that imports `AGENTS.md`, instead of writing the rules in `CLAUDE.md`?
answer: >-
  So the rules have one source of truth that every coding agent reads. Claude Code loads CLAUDE.md, which pulls in
  AGENTS.md; other agents read AGENTS.md directly. Two copies would drift apart.
explanation: >-
  Duplicated rules diverge, and an agent then follows whichever copy it happened to load. A pointer file keeps every
  tool on the same rules.
```

```question
prompt: What does an AGENTS.md linter catch, and what can it never catch?
answer: >-
  It catches structure: missing or empty required sections, duplicate headings, a file that is too long. It cannot
  tell whether two rules contradict each other in meaning or whether a rule is wise. People review that.
explanation: >-
  Automated checks remove the cheap mistakes so review time goes on the judgement calls.
```

## Hands-on

Implement the **AGENTS.md linter** in `index.ts`:

- `parseSections(markdown)`: every level-2 heading (`## `, not `### `) outside a fenced code block (```` ``` ```` or `~~~`). Strip a leading number such as `1. ` or `2) ` from the title. `line` is 1-based; `body` is everything up to the next level-2 heading, trimmed.
- `lintAgentsMd(markdown, required)`: for each required name, a section whose title contains it, ignoring case. Errors: `Missing section: <name>` at line 1, `Empty section: <title>` at the heading's line, `Duplicate section: <title> (first at line N)` when a title repeats (ignoring case). A warning when the file has more than `MAX_LINES` lines, at line `MAX_LINES + 1`, whose message says `keep it under 200`. Sort problems by line.
- `findImports(markdown)`: every `@path` that starts a line or follows whitespace, outside fenced blocks and code spans. `mara@harbour.example` is not an import.

## Recap and next

Instruction files carry what the agent cannot see: rules, routines, the stop switch and the protected files. Keep them short, keep one source of truth, and lint their structure. **Next:** step 1.2 works out which instruction files apply in a session, and in what order.
