# Precedence: which instructions apply

## Concept

A Claude Code session rarely reads just one instruction file. An organisation can deploy a managed file to every machine, each person has their own `~/.claude/CLAUDE.md`, the repository has its `CLAUDE.md`, a developer can keep private notes in `CLAUDE.local.md`, and subdirectories can carry their own files. Before you can reason about what an agent will do, you need to know which of these it has read, and in what order.

```text
/etc/claude-code/CLAUDE.md      managed: organisation-wide
~/.claude/CLAUDE.md             user: you, every project
/work/CLAUDE.md                 ancestors of the working directory,
/work/harbour/CLAUDE.md           root first
/work/harbour/CLAUDE.local.md   local: you, this project (git-ignored)
/work/harbour/web/CLAUDE.md     subdirectory: loaded when the agent
                                  first works on a file there
```

Why a senior engineer cares: "the agent ignored our rule" is often "the agent never loaded our rule", or "a more specific file quietly said the opposite". Knowing the load order turns that from a mystery into a lookup.

## Theory

**Load order.** Claude Code loads instruction files from the broadest scope to the most specific: the managed policy file, then the user file, then `CLAUDE.md` (or `.claude/CLAUDE.md`) and `CLAUDE.local.md` in every directory from the filesystem root down to the working directory. Within one directory, `CLAUDE.local.md` comes after `CLAUDE.md`. Files in subdirectories below the working directory are not loaded at launch: each one loads the first time the agent reads, writes or edits a file in that subdirectory.

Source: [How Claude remembers your project](https://code.claude.com/docs/en/memory).

**Concatenated, not overridden.** All the files are added to the context; none replaces another. Content read later sits closer to the work, but nothing makes the later file win. If two files contradict each other, the agent may follow either one. That is why contradictions are a defect to find and remove, not a precedence puzzle to rely on.

**AGENTS.md by default.** When there is no `CLAUDE.md` or `CLAUDE.local.md` at or above the working directory, Claude Code reads `AGENTS.md` in their place. When a `CLAUDE.md` exists, it reads the `CLAUDE.md` files only, unless one of them imports `AGENTS.md`. Settings can change this default, and older versions and some sessions do not read `AGENTS.md` at all; the resolver you write models the default. The one-line `CLAUDE.md` that imports `AGENTS.md` behaves the same everywhere, which is why the kit recommends it.

Source: [How Claude remembers your project](https://code.claude.com/docs/en/memory).

**A team precedence rule: add, never relax.** Because the agent itself does not resolve conflicts, the team does it in review, with one rule borrowed from the head office: a more specific file may add a rule or tighten one, but never relax one. A repository may forbid what a person's own file allows; a subdirectory may require extra checks; nothing more specific may allow what something broader forbids or requires. The same rule governs a product repository's own `AGENTS.md` relative to the head office: it adds restrictions inside that repository, and never weakens the head office's rules.

**Instructions are guidance, not enforcement.** A rule in a markdown file is a request the model follows very reliably but not perfectly. For anything that must never happen (reading a secrets file, pushing to `main`), back the instruction with enforcement: permission deny rules, hooks, branch protection. Instruction files say what to do; enforcement makes the worst thing impossible.

## Check questions

```question
prompt: Mara starts Claude Code in `/work/harbour`. The repository has `/work/harbour/CLAUDE.md` and `/work/harbour/pipelines/CLAUDE.md`. When does the second file load?
options:
  - At launch, with the first
  - The first time the agent reads or edits a file in `pipelines/`
  - Never; only the working directory's file loads
answer: The first time the agent reads or edits a file in `pipelines/`
explanation: >-
  Files above and at the working directory load at launch. Files in subdirectories load on demand, so a large
  repository does not pay for every team's rules in every session.
```

```question
prompt: The project `CLAUDE.md` says "never run database migrations". A developer's `CLAUDE.local.md`, read later, says "migrations are fine locally". What does Claude Code do?
options:
  - The later file always wins
  - The earlier file always wins
  - Both are in context, so the agent may follow either; the contradiction is a defect to fix
answer: Both are in context, so the agent may follow either; the contradiction is a defect to fix
explanation: >-
  Instruction files are concatenated, not merged by rules. A precedence check in review, using "add, never relax",
  catches the conflict before an agent has to guess. If the rule really must hold, back it with a permission deny rule.
```

```question
prompt: A repository has an `AGENTS.md` and, in the same directory, a `CLAUDE.md` containing only build notes, with no import. Which file does Claude Code read by default?
answer: Only the `CLAUDE.md`. When a CLAUDE.md exists at or above the working directory, AGENTS.md is not read unless a CLAUDE.md imports it.
explanation: >-
  This is the classic way rules get lost: someone adds a CLAUDE.md for a small note and the AGENTS.md silently stops
  loading. A one-line CLAUDE.md that imports @AGENTS.md avoids it.
```

```question
prompt: Why is "a more specific file may tighten but never relax" a good team rule even though Claude Code does not enforce it?
answer: >-
  Broad files carry the rules that protect everyone (organisation policy, the head office's owner gates). If a narrower
  file could relax them, anyone with write access to one subdirectory could switch off a company-wide safeguard.
  Tightening is always safe; relaxing needs the owner of the broader rule.
explanation: >-
  Precedence that only adds restrictions means you can read the broadest file and know the floor every session stands on.
```

## Hands-on

Implement the **precedence resolver** in `index.ts`. `ancestors(dir)` is given.

- `loadOrder(cwd, existing, touched)`: the files a session loads, in order, using only files in `existing` and never the same file twice:
  1. `MANAGED`, then `USER`.
  2. For each ancestor of `cwd`, root first: `CLAUDE.md`, `.claude/CLAUDE.md`, `CLAUDE.local.md` (the kit's order within one directory; the docs only fix that `CLAUDE.local.md` comes after `CLAUDE.md`).
  3. If step 2 found none of those three names in any ancestor, load each ancestor's `AGENTS.md` instead. (The kit models only an `AGENTS.md` in each ancestor; it leaves out `.claude/AGENTS.md` and a subdirectory's `AGENTS.md` loaded on demand.)
  4. For each touched file below `cwd`, in order: `CLAUDE.md` then `CLAUDE.local.md` in each directory from just below `cwd` down to the file's own directory. Files outside `cwd` add nothing.
- `effectivePolicy(statements)`: apply the "add, never relax" rule in load order. The first statement sets a topic; a later `require` or `forbid` replaces an `allow`; a later `allow` after `require` or `forbid` is a `relaxation`; `require` after `forbid` (or the reverse) is a `conflict`. Refused statements leave the earlier one standing and produce a problem naming both sources.

## Recap and next

Instruction files load broadest first, subdirectories on demand, all concatenated. Contradictions are defects; the team's rule is that specific files add restrictions and never relax them, and rules that must hold get enforcement behind them. **Next:** step 1.3 protects the files that hold those rules.
