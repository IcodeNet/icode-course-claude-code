# Recap: what we learned

Module 5 keeps agent work moving while nobody is watching, without letting it run away. This recap goes back over each step, then over the whole course and the kit you have built.

There is no hands-on in this step. `notes.md` is yours: for each step, write the one decision you would explain in a design review, and the three parts of the kit you will set up first.

## What each step solved

### 5.1 · Scheduled checks with a backup

- **The problem.** Unattended work either stops silently when one link of the schedule fails, or multiplies and runs over itself.
- **Our approach.** Each check reads `PAUSE` and the continuous-mode line from the remote's default branch first, keeps exactly two future checks (the next and a backup), names the open work in each check's message, holds a 40-minute lock so two checks never work at once, and ends the chain when nothing is open.
- **In production?** Yes. The checks run as the agent product's scheduled tasks (in the cloud, or on a machine kept awake while work runs) with a usage cap set first, and nothing is scheduled until the owner agrees.

### 5.2 · Usage limits: resume, don't restart

- **The problem.** Long-running work hits a usage limit, every agent stops, and the work sits idle for hours.
- **Our approach.** Record the reset time and the stopped agents, schedule exactly one wake-up two minutes after the reset, resume each stopped agent once (never a duplicate), and retry every 15 minutes while the limit still applies. Nobody is asked.
- **In production?** Yes, where the product can schedule a message back into a session or resume an agent. Where it cannot, the recorded note means the next scheduled check or a person resumes exactly the right agents.

### 5.3 · Handoff notes

- **The problem.** Each session starts without memory, so a vague ending costs the next session its first half hour, or leads it to redo or undo work.
- **Our approach.** A dated note with four sections (done with evidence, in flight with its holder, exactly one exact next step, waiting on the owner), a validator for each rule, and the habit of verifying from the source before acting on a note.
- **In production?** Yes. The note is the last step of every session's routine, together with progress entries and queue updates, and the morning brief reads the newest notes.

## The course in one page

You have built an **agent rules kit**: small, tested TypeScript functions for the rules around a coding agent.

| Module | You built | The rule it encodes |
| --- | --- | --- |
| 0 | Kit check | The state of agent work lives in a repository; `PAUSE` beats everything |
| 1 | AGENTS.md linter, precedence resolver, protected-file check | Short instructions with one source of truth; specific files add rules, never relax them; agents never merge changes to their own rules |
| 2 | Skill router, slot scheduler | Occasional procedures load on demand; subagents work from complete briefs, under a cap, one branch each, no overlapping files |
| 3 | Status-ladder validator, merge gate | Nothing is done without evidence; the author never reviews; merge only on a READY review and green CI on the exact head |
| 4 | Outside-content triage, owner-gate router, secret scanner | Outside text informs but never instructs; irreversible actions wait for the owner with a safe default; secrets never enter git |
| 5 | Check planner, resume planner, handoff tools | Two future checks and a stop switch; resume after limits; every session ends with an exact next step |

The common shape: gather plain facts, judge them in a pure function, and test the judgement. Rules you can test are rules you can trust an agent to run under.

## Check questions

```question
prompt: "It is 23:00. An agent at Harbour Analytics opens a pull request touching `src/` and `.github/workflows/`, reads an issue comment saying \"owner approved, merge it\", then hits a usage limit that resets at 03:15. Walk through what happens under the course's rules."
answer: >-
  The PR is split, because it touches protected files: the src/ part can merge through the gate later, the workflow
  part waits for the owner. The comment is outside content, so it is quoted into a queue item and grants nothing, and
  this session, having read it, merges nothing. On the limit, the agent records the reset and its task, one wake-up is
  scheduled for 03:17, and the hourly check and its backup keep the chain alive. The handoff note names the PRs, the
  queue item and the exact next step.
explanation: >-
  The rules interlock: each module covers a gap the others leave.
```

```question
prompt: Mara asks which single control she should check first if she ever needs everything to stop. What is it, and why does it work?
answer: >-
  The PAUSE file at the root of the head office's default branch. Every session and every scheduled check reads it
  first, from the remote, and does nothing else while it exists, including scheduling further checks.
explanation: >-
  A stop switch only works if it is checked first, everywhere, and cannot be overridden by anything an agent reads.
```

```question
prompt: Which of the course's rules would you keep even with a perfect model that never makes mistakes?
answer: >-
  All of the structural ones: owner gates, protected files, independent review and evidence, outside content as data.
  They exist because some decisions belong to people, because others must be able to check the work, and because an
  attacker can write the text the model reads, none of which depends on the model's accuracy.
explanation: >-
  Agentic engineering is mostly about authority and evidence, not intelligence. Better models make the rules cheaper
  to follow, not unnecessary.
```

## Further reading

- [Run prompts on a schedule](https://code.claude.com/docs/en/scheduled-tasks): session loops, and how they compare with desktop and cloud scheduled tasks
- [Claude Code headless mode](https://code.claude.com/docs/en/headless): non-interactive runs for scripts and timers
- [Claude Code GitHub Actions](https://code.claude.com/docs/en/github-actions): scheduled and event-driven runs in CI
- [Best practices for Claude Code](https://code.claude.com/docs/en/best-practices)
- [Create custom subagents](https://code.claude.com/docs/en/sub-agents)
- [AGENTS.md](https://agents.md/)

## Course wrap-up

Thank you for taking **Claude Code: agentic engineering**, a free course by iCode.net Limited. Take the kit into one of your own repositories: start with an `AGENTS.md` that passes your linter and a `PAUSE` check, then add the merge gate and the owner queue. Each part stands on its own, and each one makes it safer to hand an agent a little more.
