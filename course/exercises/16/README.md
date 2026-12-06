# Review findings and the merge gate

## Concept

The status ladder says what evidence a claim needs. This step turns the most important rung, **merged**, into a decision an agent can make safely on its own: a **merge gate**. At Harbour Analytics an agent may merge a pull request only when all of these hold at once:

```text
✔ a review by someone other than the author
✔ the review read the commit that is the head of the PR right now
✔ the verdict is READY, with no open blocking findings
✔ CI is green on that same head commit
✔ the PR is small enough to review properly
✔ it touches no protected files (those go to the owner)
```

If any one fails, the gate lists every reason, so the next step is obvious.

Why a senior engineer cares: letting agents merge is where the time savings are, and where the damage happens. A gate made of checkable facts lets you grant that permission without trusting anyone's mood on the day.

## Theory

**Independent review.** The reviewer is a different session, agent or person, and their identity is recorded on the pull request. They review the change in front of them, run each check once, and keep the report short. A larger, slower model is worth spending on critical reviews only: security boundaries, money or cloud cost, data-loss risk, release go or no-go.

**Three severities.** Every finding is one of:

| Severity | Means | Blocks the merge? |
| --- | --- | --- |
| **blocking** | Wrong, unsafe, or breaks something | Yes, until resolved |
| **should-fix** | Worth fixing, safe to follow up | No; becomes a follow-up item |
| **nit** | Taste, wording, small polish | No |

A finding with an unclear severity is treated as blocking. Failing safe costs a short clarification; failing open can cost an incident.

**The review must match the head.** A review records the commit it read. If the author pushes again afterwards, the review describes code that no longer exists. Same for CI: the run must be on the exact head SHA. A green tick from five minutes and one commit ago is not evidence.

**Small pull requests.** One focused change per pull request, with what changed, the evidence and what is untested. Small changes get real reviews; large ones get skimmed, and reviewers miss what matters. The gate enforces a size limit (Harbour uses 400 changed lines and 15 files) and sends anything larger back to be split.

**Enforce it on the platform too.** GitHub branch protection can require a number of approving reviews, required status checks and, with "require approval of the most recent reviewable push", a fresh approval after new commits. The agent's own gate and the platform's rules check the same things from two sides.

## Check questions

```question
prompt: "A review says `Verdict: READY` with one open `[should-fix]` finding. CI is green on the head commit, and the reviewer is a different session. Can the agent merge?"
options:
  - No, every finding must be resolved first
  - Yes, and the should-fix finding becomes a follow-up item
  - Only if the author agrees with the finding
answer: Yes, and the should-fix finding becomes a follow-up item
explanation: >-
  Only blocking findings stop a merge. Should-fix findings are recorded and handled in a follow-up, which keeps small
  changes moving without losing the feedback.
```

```question
prompt: The reviewer read commit `9d41e07` and said READY. The author then pushed `b27c1aa` to fix a typo in a comment. What does the gate say?
answer: >-
  It refuses: the review is for 9d41e07 but the head is b27c1aa, and CI must also run on b27c1aa. The review needs
  refreshing on the new head, however small the push.
explanation: >-
  "Just a typo" is unverifiable from the outside. Tying review and CI to the head SHA makes the rule mechanical.
```

```question
prompt: "A reviewer writes `- [major] The export writes customer emails to the log`. The kit only knows blocking, should-fix and nit. How should the gate treat it, and why?"
answer: As blocking. An unknown severity is treated as the strictest one, so an unclear finding can never slip past the gate.
explanation: >-
  Fail closed on ambiguity. The fix is cheap: the reviewer restates the severity using the agreed words.
```

```question
prompt: Why does the gate reject a 950-line pull request even with a READY review and green CI?
answer: >-
  Large changes cannot be reviewed properly, so the READY verdict is weak evidence. Splitting it into focused PRs makes
  each review meaningful and each change independently reversible.
explanation: >-
  The size limit protects the quality of the review, which is the evidence everything else leans on.
```

## Hands-on

Implement the **merge gate** in `index.ts`:

- `parseReview(text)`: read `Reviewer:`, `Commit:` and `Verdict:` lines (field names in any case, at the start of a line). The verdict is `READY`, `CHANGES` or `NONE` when missing or unrecognised. Each line `- [tag] text` (or `* [tag] text`) is a finding: `should-fix` and `nit` as written, any other tag `blocking`. A finding ending `(resolved)` is resolved, with that marker removed from its text.
- `mergeGate(pr, review, ci, limits)`: list every reason that applies, in order: `review by the author does not count`; `review is for <commit>, head is <sha>`; `verdict is <verdict>, not READY`; `N open blocking finding(s)`; `CI ran on <sha>, head is <sha>`, or else `CI is <conclusion>` when not a success; `too large: N lines in M files; split it` when over either limit; `touches protected files: the owner merges`. `merge` is true only with no reasons. `followUps` holds the text of open should-fix findings.

## Recap and next

An agent merges only on an independent READY review of the head commit, no open blocking findings, green CI on that same commit, a small change and no protected files. **Next:** the Module 3 recap.
