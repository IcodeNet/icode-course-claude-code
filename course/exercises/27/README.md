# Handoff notes

## Concept

Every agent session ends: the work is finished, the turn is over, a limit is hit, the connection drops. The next session (a scheduled check, a resumed agent, a person on Monday morning) starts with no memory of it. Whatever it needs to continue has to be written down.

The head office's answer is the **handoff note**: a short, dated file in `handoffs/`, written at the end of every session, in a fixed shape:

```md filename=handoffs/2026-03-04.md
# Handoff 2026-03-04

## Done
- CSV export merged: PR #41, merge commit 77e01d4

## In flight
- `agent/docs-refresh`: rewriting docs/reports.md, about half done

## Next step
- Review PR #44 against `rules/core.md` section 2, then merge if READY

## Waiting on the owner
- queue/0007-create-a-reporting-database.md
```

Why a senior engineer cares: unattended work is only as good as its weakest handover. A vague note ("made good progress, keep going") costs the next session its first half hour rediscovering the state, and sometimes leads it to redo or undo work. A note in a checkable shape costs a minute to write and saves that every time.

## Theory

**Four sections, each with a job.**

| Section | Holds | Must include |
| --- | --- | --- |
| Done | What finished in this session | Evidence: a commit SHA, a pull request number or a link (Module 3) |
| In flight | What is started but not finished | The branch, pull request or agent that holds it |
| Next step | The single thing to do first | Something exact: a branch, PR, file or command |
| Waiting on the owner | Questions in `queue/` that block work | The queue file |

**Exactly one next step.** Not a to-do list: the queue and the roadmap hold those. One step, the one that comes first, named precisely enough that a fresh session can start on it without asking. "Keep going" fails; "Review PR #44 against `rules/core.md` section 2" works.

**Write it even when stopping part way.** A session that stops early (a usage limit, a lost connection, a long-running job still going) writes where it stopped and the exact next step. That is what lets the wake-up from step 5.2 and the checks from step 5.1 continue without guessing.

**Notes can be stale; verify from the source.** A handoff says what was true when it was written. The next session reads it first, then checks the source (fetches the remote, reads CI and the pull requests) before acting. The note tells it where to look; the source tells it what is true now.

**The end-of-session routine.** In the head office, every session ends the same way: a `progress/` entry for each finished item with its evidence, queue items added or closed (each new one with a recommended default), the handoff note, and, if continuous mode is on, a check that the next check and its backup are scheduled.

## Check questions

```question
prompt: "Which next step is good enough for a fresh session?"
options:
  - "Continue with the export work"
  - "Run `npm test` on `agent/export-xlsx` and fix the failing date test"
  - "Finish everything in the roadmap"
answer: "Run `npm test` on `agent/export-xlsx` and fix the failing date test"
explanation: >-
  It names the branch and the command, and says what to look for. A fresh session can start on it at once. The other
  two require knowledge the session does not have.
```

```question
prompt: A Done item reads "Fixed the flaky chart test". What is wrong with it, and how would you fix it?
answer: >-
  It has no evidence, so nobody can check it or find the change. Add the commit SHA or the pull request:
  "Fixed the flaky chart test: PR #46, commit 5be0c21".
explanation: >-
  Done items follow the evidence-first rule. If it is not linked, it is a claim.
```

```question
prompt: 'The next session reads yesterday''s handoff saying "PR #44 waiting for review". What should it do before acting on that?'
answer: >-
  Check the source: fetch the remote and look at PR #44 and its CI now. The review may have happened, the PR may have
  new commits, or it may already be merged.
explanation: >-
  Handoffs point at the state; they are not the state. Verifying first avoids acting on a picture that is hours old.
```

## Hands-on

Implement the **handoff tools** in `index.ts`:

- `parseHandoff(markdown)`: the date from a title line `# Handoff YYYY-MM-DD`; each `## ` heading switches section when it matches one in `SECTIONS` ignoring case (bullets under unknown sections are ignored); `- item` and `* item` lines add to the current section, except `(none)`.
- `validateHandoff(note)`: problems in this order: `Missing date: the title is '# Handoff YYYY-MM-DD'`; `Done item has no evidence: <item>` (needs a lower-case hex SHA of 7 to 40 characters standing alone as a word, a `#number` or a link); `In-flight item names no branch, PR or agent: <item>` (needs a `#number` or a `code` name); then `No next step`, `More than one next step: pick the one that comes first`, or `Next step is not exact: name the branch, PR, file or command` (needs a `#number` or a `code` name).
- `renderHandoff(note)`: the title, then each section in `SECTIONS` order after a blank line, with `- (none)` for an empty one, ending with a newline.

## Recap and next

Every session ends with a dated note: done with evidence, in flight with its holder, one exact next step, and what waits for the owner. The next session reads it, then verifies from the source. **Next:** the Module 5 recap and the course wrap-up.
