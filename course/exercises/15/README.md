# The status ladder: evidence first

## Concept

"Done" is the most dangerous word an agent says. It might mean the code is written, or committed, or pushed, or passing CI, or reviewed, or merged, or working in front of a user. An agent that says "done" when it has only written the code is not lying on purpose: it simply has no shared definition to check itself against.

The head office fixes this with two rules. **Evidence first**: nothing is called implemented, pushed, reviewed, tested or complete without an artefact someone else can check: a commit SHA, a pull request, a CI run, test output or an observed result. And **the status ladder**: every piece of work is described by the exact step it has reached.

```text
planned → in-progress → committed-locally → on-origin → ci-verified
        → reviewed → merged → e2e-verified → complete
```

Why a senior engineer cares: agents produce a lot of work quickly, and most of the risk is in the gap between "the agent said so" and "it is so". A ladder with required evidence at each step closes that gap with something a script can check.

## Theory

**The ladder and its evidence.** Each step needs everything below it, plus one thing more:

| Level | Means | Adds |
| --- | --- | --- |
| `planned` | Written down; no work yet | nothing |
| `in-progress` | Work started on a named branch | the branch |
| `committed-locally` | Commits exist only in one session's clone | a commit SHA |
| `on-origin` | Pushed; visible on the remote | the pull request |
| `ci-verified` | Required checks passed on that exact commit | a green CI run on that SHA |
| `reviewed` | An independent reviewer read it and recorded findings | a reviewer who is not the author |
| `merged` | On the default branch | the merge commit |
| `e2e-verified` | Seen working where it is used | what was observed, and where |
| `complete` | Merged, verified, and recorded | the progress entry |

**"Committed locally" is its own step for a reason.** A commit in one session's clone is invisible to everyone else and disappears with the session. Agents often say "I've committed it" when nothing is on the remote. Naming the step makes the difference obvious.

**CI on the exact commit.** A green run on an earlier commit says nothing about the code in front of you. The evidence must name the SHA it ran on, and that SHA must be the one being claimed.

**No self-certification.** The author of a change never reviews it. A second session, a different agent or a person reads it and records findings. The ladder makes this checkable: a review whose reviewer equals the author does not count.

**Downgrade, don't argue.** When a claim outruns its evidence, the honest answer is the highest level the evidence supports, plus what is missing. A validator that says "claims merged, evidence supports on-origin (missing: ci, reviewer, mergedCommit)" turns an argument into a to-do list. The ladder is climbed in order: evidence for a high step does not make up for a gap lower down.

## Check questions

```question
prompt: An agent reports "the CSV export is done" and gives branch `agent/export-csv` and commit `3f9c2ab`. No pull request exists. Which level is that?
options:
  - complete
  - on-origin
  - committed-locally
answer: committed-locally
explanation: >-
  A branch and a SHA show commits exist, but without a pull request (or a visible remote branch) nobody else can see
  them. That is committed-locally, however finished the code feels to its author.
```

```question
prompt: CI was green on commit `a1b2c3d`. The agent then pushed a small fix, `e4f5a6b`, and says the work is CI verified. Is it?
answer: No. CI must pass on the exact commit being claimed. The green run was on a1b2c3d; e4f5a6b has no evidence until its own run passes.
explanation: >-
  "It was green a minute ago" is how broken code gets merged. Small fixes break builds as often as large ones.
```

```question
prompt: An agent writes a change and then reviews it carefully in the same session, recording two findings. Why does the ladder not accept that as reviewed?
answer: >-
  The author is not an independent reviewer. The same session shares the same assumptions and blind spots, so its
  review mostly confirms what it already believed. A different session, agent or person must review.
explanation: >-
  No self-certification is a structural rule, not a comment on the author's diligence.
```

```question
prompt: A progress entry claims `complete` and links a merge commit and a progress note, but no CI run. What should a validator say?
answer: >-
  That the claim is not supported: it stops at the first gap (on-origin, if branch, commit and PR exist) and lists ci,
  and any other missing items, as missing. Evidence for later steps does not fill an earlier gap.
explanation: >-
  The ladder is cumulative. Skipping a rung is exactly the kind of shortcut the ladder exists to catch.
```

## Hands-on

Implement the **status-ladder validator** in `index.ts`:

- `rank(level)`: the index in `LADDER`; throw `Unknown level: <level>` otherwise.
- `missingFor(level, evidence)`: what a claim at this level lacks, cumulatively and in ladder order: `branch`; `commit` (must match a lower-case hex SHA of 7 to 40 characters); `pr`; for CI exactly one of `ci` (none), `ci on this commit` (another SHA) or `green ci` (not a success); then `author` and `reviewer` when absent, or `independent reviewer` when they are the same; `mergedCommit`; `observed`; `progressNote`.
- `supportedLevel(evidence)`: the highest level reached by climbing from `planned` until the first level with something missing.
- `checkClaim(entry)`: `ok`, or `<item>: claims <level>, evidence supports <supported> (missing: a, b)`.

## Recap and next

Evidence first, a ladder with one more artefact per step, CI on the exact commit, and a reviewer who is not the author. Claims that outrun evidence are downgraded, not debated. **Next:** step 3.2 turns review findings and CI into a merge gate.
