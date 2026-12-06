# Recap: what we learned

Module 1 is about the instructions an agent starts every session with: what goes in them, which ones apply, and who may change them. This recap goes back over each step: the problem it solves, how the course handles it, and what a team does at work.

There is no hands-on in this step. `notes.md` is yours: for each step, write the one decision you would explain in a design review.

## What each step solved

### 1.1 · What goes in AGENTS.md and CLAUDE.md

- **The problem.** Instruction files grow into long, unstructured notes. The rules that matter most (the stop switch, how to start and end a session, what is protected) are missing or buried, and two copies of the rules drift apart.
- **Our approach.** One source of truth in `AGENTS.md`, a one-line `CLAUDE.md` that imports it, five required sections, a short file with detail moved out, and a linter for the structure.
- **In production?** Yes. Run the linter in CI on every pull request that touches instruction files, and keep the file short enough that people actually review changes to it.

### 1.2 · Precedence: which instructions apply

- **The problem.** Several instruction files load in one session, all concatenated. A narrower file can quietly contradict a broader one, and the agent may follow either.
- **Our approach.** Model the load order (managed, user, ancestors root first, local after project, subdirectories on demand, `AGENTS.md` by default only when no `CLAUDE.md` exists, and not at all in older versions or some sessions) and resolve statements with "add, never relax", reporting every relaxation and conflict.
- **In production?** Partly. Teams rarely parse rules into topics automatically; they apply "add, never relax" in review, and put anything that must hold into enforcement: managed settings, permission deny rules, hooks and branch protection.

### 1.3 · Protected files

- **The problem.** An agent that can merge changes to its own rules or to the CI that checks it can remove any safeguard.
- **Our approach.** A list of protected paths, a matcher for exact files, folders and globs, and a planner that splits mixed changes so the ordinary part is not held up.
- **In production?** Yes, with enforcement: `CODEOWNERS` for the protected paths, branch protection requiring a code owner's review, and Claude Code permission rules that deny edits to the most sensitive files.

## Check questions

```question
prompt: "A new starter adds `CLAUDE.md` with two build tips to a repository that already has a full `AGENTS.md`. Which Module 1 check would have caught the problem this creates, and what is the fix?"
answer: >-
  The precedence resolver: with a CLAUDE.md present, Claude Code stops reading AGENTS.md by default, so the full
  rules vanish from every session. The fix is to make CLAUDE.md import @AGENTS.md (and keep the tips in AGENTS.md).
explanation: >-
  A small, well-meant file can switch off the main rules. Knowing the default load behaviour is what makes this visible.
```

```question
prompt: Which of these belongs in enforcement rather than only in an instruction file?
options:
  - "Prefer small functions"
  - "Never read the production secrets file"
  - "Write commit messages in the present tense"
answer: "Never read the production secrets file"
explanation: >-
  Style guidance can tolerate the occasional miss. A rule whose single breach is a security incident needs a
  permission deny rule or sandboxing behind it, so the worst case is impossible rather than unlikely.
```

```question
prompt: Mara wants agents to be able to fix typos in `rules/core.md` without waiting for her. What would you advise?
answer: >-
  Keep rules/ protected. Typo fixes are cheap for her to merge, and an exception for "small" changes to protected
  files invites a judgement call the rule exists to avoid. If the wait is the problem, batch the proposals into one
  pull request she reviews once a day.
explanation: >-
  Exceptions to a structural safeguard turn it back into a judgement call. Lower the cost of the owner's review instead.
```

## Further reading

- [How Claude remembers your project](https://code.claude.com/docs/en/memory): CLAUDE.md locations, load order, imports, `.claude/rules/` and AGENTS.md
- [AGENTS.md](https://agents.md/)
- [Configure permissions](https://code.claude.com/docs/en/permissions): deny rules and managed policies
- [Automate actions with hooks](https://code.claude.com/docs/en/hooks-guide): deterministic checks around the agent
- [About code owners](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners)
- [About protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)

**Next:** Module 2 packages instructions into skills and splits work across subagents without collisions.
