# Subagents, briefs and parallel work

## Concept

Claude Code can hand a task to a **subagent**: a separate agent with its own context window, its own instructions and its own tool access. The main session stays focused while the subagent reads, searches or builds, and only its result comes back. Several subagents can work at the same time.

That is powerful and easy to misuse. A subagent starts with a fresh context: it does not see the conversation, the files the main session read, or the decisions made so far. Whatever it needs, it gets from the **brief** it is handed. And two agents changing the same file at the same time produce a merge conflict at best and silently lost work at worst.

Harbour Analytics runs at most three agents at a time. Each has a brief, its own branch, and a list of files it may change:

```text
slot 1  agent/export-csv   src/export.ts, tests/export.test.ts
slot 2  agent/docs-refresh docs/
slot 3  (free)             next in the queue: fix-chart (src/reports/);
                           no running slot touches src/reports/,
                           so it starts
```

Why a senior engineer cares: parallel agents are a concurrency problem. The same tools apply as with threads: a bounded pool, explicit ownership of shared resources, and work units that carry everything they need.

## Theory

**Subagents in Claude Code.** A subagent is defined in a Markdown file with frontmatter (`name`, `description`, and optionally `tools` and `model`) in `.claude/agents/` for a project or `~/.claude/agents/` for you. Its body becomes its system prompt. Claude delegates based on the description, or you name the subagent yourself. Each one runs in its own context window with your permission rules, and its work counts towards the same usage limits as the main conversation.

Source: [Create custom subagents](https://code.claude.com/docs/en/sub-agents).

**A good brief.** Because the subagent knows nothing else, a brief carries:

| Part | Example |
| --- | --- |
| Goal | "Add CSV export to the monthly report" |
| Branch | `agent/export-csv`, never `main` |
| Files | `src/export.ts`, `tests/export.test.ts` |
| Done when | "npm test passes; the CSV opens in a spreadsheet with headers" |
| Report | What changed, the evidence, what is untested |

A brief without "done when" invites an agent to declare victory early. A brief without a file list makes collisions impossible to predict.

**A cap on concurrency.** Claude Code allows many subagents at once, but every agent spends usage and produces work someone must review. A team cap (Harbour uses three) keeps the review load and the spend bounded. The rule that goes with it: before ending a turn, fill every free slot with the next unblocked item, so the cap is a ceiling, not an excuse to idle.

**One branch per workstream, no overlapping files.** Each agent works on its own branch, and the scheduler never runs two agents whose file lists overlap: the same file, or a folder containing the other's file. Work that overlaps waits for the slot holding those files to finish. Git worktrees (or separate clones) give each agent its own working directory, so they do not trip over each other's uncommitted changes.

**Priority order, with skipping.** The queue is in priority order, but a blocked item does not block everything behind it. If item 1 overlaps a running agent, item 2 can start. The scheduler records why each item is waiting, so a person can see at a glance what is blocked and on what.

## Check questions

```question
prompt: Mara asks a subagent to "fix the bug we discussed". What goes wrong?
options:
  - Nothing; the subagent can read the conversation
  - The subagent starts with a fresh context, so it has no idea which bug, which files, or what fixed means
  - The subagent refuses vague tasks
answer: The subagent starts with a fresh context, so it has no idea which bug, which files, or what fixed means
explanation: >-
  Subagents do not see the main conversation's history. The brief is everything: goal, branch, files, done-when and
  the shape of the report.
```

```question
prompt: Two queued items are "refactor everything in `src/reports/`" and "fix a typo in `src/reports/chart.ts`". One agent is already running on `src/reports/`. What does the scheduler do with each?
answer: >-
  Both wait, with the reason "overlaps" and the running agent's id, because each touches files inside src/reports/.
  Items further down the queue that do not overlap can still start.
explanation: >-
  A folder in a file list owns everything inside it. Waiting is cheap; resolving two agents' conflicting edits is not.
```

```question
prompt: The cap is three, two agents are running, and everything left in the queue overlaps one of them. What should the session do before ending its turn?
answer: >-
  Leave the slot free and say so in one line, naming what the waiting items are blocked on. It must not invent work to
  fill the slot.
explanation: >-
  Fill every free slot with unblocked work, but only real work. An idle slot with a stated reason is honest; a made-up
  task to look busy wastes usage and review time.
```

```question
prompt: Why give each parallel agent its own branch, even when their files do not overlap?
answer: >-
  So each change can be reviewed, tested in CI, merged or abandoned on its own. Mixing two workstreams on one branch
  ties their fate together: one failing change blocks the other, and a review has to untangle both.
explanation: >-
  One branch per workstream keeps pull requests small and independent, which is what makes review and evidence
  (Module 3) practical.
```

## Hands-on

Implement the **slot scheduler** in `index.ts`:

- `validateBrief(brief)`: problems in this order: `Missing goal` (blank), `Missing branch` (blank) or `Branch must not be the default branch: <branch>` (`main` or `master`), `No files: a brief names the files it may change`, `No done-when: a brief says how to tell it is finished`.
- `overlaps(a, b)`: true when any pair is the same path, or one is a folder (ends with `/`) that the other starts with. `src/a.ts` and `src/ab.ts` do not overlap.
- `fillSlots(running, queue, cap)`: walk the queue in order. The first reason that applies keeps a brief waiting: `invalid brief: <first problem>`, `branch in use by <id>`, `overlaps <id>`, `no free slot`. Otherwise start it. Running agents and agents started earlier in the same call count for branches, overlaps and the cap.

## Recap and next

Subagents work from their brief alone, so the brief carries the goal, branch, files and done-when. Parallel work needs a cap, one branch per workstream and no overlapping files, and blocked items should not block the queue. **Next:** the Module 2 recap.
