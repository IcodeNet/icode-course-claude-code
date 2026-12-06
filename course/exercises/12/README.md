# Recap: what we learned

Module 2 is about scaling an agent's work without losing control: packaging procedures as skills, and handing tasks to subagents that run side by side. This recap goes back over each step: the problem it solves, how the course handles it, and what a team does at work.

There is no hands-on in this step. `notes.md` is yours: for each step, write the one decision you would explain in a design review.

## What each step solved

### 2.1 · Skills: packaged instructions

- **The problem.** Occasional procedures pile up in `CLAUDE.md`, costing context in every session, and procedures with side effects can be started by the model's own judgement.
- **Our approach.** One folder per skill with a `SKILL.md` whose frontmatter starts on line 1, a description that leads with the use case, the body loaded only on use, and `disable-model-invocation: true` for anything a person should choose to run. A parser reports missing frontmatter and descriptions.
- **In production?** Yes. Teams keep project skills in the repository so they are reviewed like code, check them in CI with a parser like yours, and treat the description as the skill's interface.

### 2.2 · Subagents, briefs and parallel work

- **The problem.** Subagents start with a fresh context, so vague tasks fail; parallel agents on the same files collide; and without a cap, spend and review load grow without limit.
- **Our approach.** A brief with goal, branch, files and done-when; a scheduler that fills free slots in priority order up to a cap, one branch per workstream, never two agents on overlapping files, and a recorded reason for everything that waits.
- **In production?** Yes, with the platform's help: subagent definitions in `.claude/agents/`, git worktrees or separate clones per agent, and the cap written in `AGENTS.md`. The overlap check is usually done by the orchestrating session from the briefs, exactly as you wrote it.

## Check questions

```question
prompt: Harbour's "weekly-report" skill drafts a report and then e-mails it to a client. How would you restructure it?
answer: >-
  Split it: a model-invocable skill that drafts the report, and the sending step either as a separate skill with
  disable-model-invocation: true or as an owner action. Messages to people outside the company wait for a person.
explanation: >-
  Keep the safe, repeatable part automatic and put a person in front of the side effect. Module 4 turns this into a
  general rule: owner gates.
```

```question
prompt: 'A brief says "done when: looks good". What is wrong, and what would you write instead?'
answer: >-
  "Looks good" cannot be checked by anyone but the author. Write a check someone else can run: "npm test passes, the
  new test for an empty month passes, and the CSV has the five agreed headers".
explanation: >-
  Done-when is the start of the evidence chain in Module 3. If it cannot be checked, nothing after it can be either.
```

```question
prompt: Why does the scheduler let item 3 start when item 1 is blocked, instead of waiting for item 1?
answer: >-
  Priority order decides who goes first among items that can run, not whether anything runs. Head-of-line blocking
  would leave slots idle while unblocked work waits, which wastes the capacity the cap allows.
explanation: >-
  The waiting list keeps the blocked item visible with its reason, so nothing is forgotten.
```

## Further reading

- [Extend Claude with skills](https://code.claude.com/docs/en/skills): where skills live, frontmatter fields and invocation control
- [Create custom subagents](https://code.claude.com/docs/en/sub-agents): subagent files, delegation and context
- [Common workflows](https://code.claude.com/docs/en/common-workflows)
- [Git worktrees with Claude Code](https://code.claude.com/docs/en/worktrees): one working directory per parallel session

**Next:** Module 3 asks how you know a piece of agent work is really done, and who gets to say so.
