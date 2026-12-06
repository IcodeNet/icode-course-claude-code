# Recap: what we learned

Module 3 answers two questions about every piece of agent work: how far has it really got, and who may say it is finished? This recap goes back over each step: the problem it solves, how the course handles it, and what a team does at work.

There is no hands-on in this step. `notes.md` is yours: for each step, write the one decision you would explain in a design review.

## What each step solved

### 3.1 · The status ladder: evidence first

- **The problem.** "Done" means different things to different people and agents. Work that exists only in one session's clone, or passed CI on an older commit, or was reviewed by its own author, gets reported as finished.
- **Our approach.** Nine named levels from `planned` to `complete`, each adding one artefact someone else can check, climbed in order, with a validator that downgrades any claim to the level its evidence supports and lists what is missing.
- **In production?** Yes. Teams record the level and its evidence links in progress notes and pull request descriptions, and a script like yours checks them in CI or in the morning brief.

### 3.2 · Review findings and the merge gate

- **The problem.** Letting agents merge saves the most time and carries the most risk, and "looks fine to me" is not a policy.
- **Our approach.** An independent review that records the commit it read, findings graded blocking, should-fix or nit (unknown means blocking), and a gate that requires a READY verdict, no open blocking findings and green CI on the exact head, a small change, and no protected files. Every failing reason is listed.
- **In production?** Yes, on two sides: the orchestrating agent runs the gate before merging, and branch protection requires reviews, status checks and a fresh approval after new pushes, so a mistake in one is caught by the other.

## Check questions

```question
prompt: 'Mara''s morning brief lists "Export CSV: complete". Which links would you expect beside it?'
answer: >-
  The branch, the commit SHA, the pull request, a green CI run on that SHA, the reviewer (not the author), the merge
  commit, what was observed working and where, and the progress entry.
explanation: >-
  Each word on the ladder is shorthand for a set of links. If the links are missing, the word is a claim, not a status.
```

```question
prompt: An agent is allowed to merge in a repository after an independent review and green CI. A pull request it opened changes `.github/workflows/ci.yml` and `src/report.ts`. What happens?
answer: >-
  The gate refuses because the PR touches protected files. The agent splits it: the report change can merge through
  the gate, and the workflow change waits for the owner.
explanation: >-
  Merge permission never extends to the files that control the checks themselves. This is Module 1's protected files
  meeting Module 3's gate.
```

```question
prompt: Why record the reviewer's identity on the pull request instead of just a tick?
answer: >-
  So anyone can check that the reviewer was not the author and was the right kind of reviewer for the change. A tick
  without a name cannot prove independence.
explanation: >-
  Evidence is something someone else can check. A name and the commit reviewed make the review itself evidence.
```

## Further reading

- [Best practices for Claude Code](https://code.claude.com/docs/en/best-practices): give Claude a check to run
- [About protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches): required reviews and status checks
- [About status checks](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/collaborating-on-repositories-with-code-quality-features/about-status-checks)
- [Claude Code GitHub Actions](https://code.claude.com/docs/en/github-actions): running Claude in CI, including reviews

**Next:** Module 4 keeps agents away from the actions only a person should take.
