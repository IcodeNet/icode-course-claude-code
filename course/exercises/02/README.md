# Recap: what we learned

Module 0 sets up the frame for the whole course: the state of agent work lives in a repository, rules are code you can test, and a stop switch beats every other instruction. This recap goes back over the step: the problem it solves, how the course handles it, and what a team does at work.

There is no hands-on in this step. `notes.md` is yours: write the one idea you would explain to a teammate.

## What each step solved

### 0.1 · What you'll build and how this course works

- **The problem.** A team gives an agent more work and more freedom, but the state of that work lives in one chat. When the chat ends or hits a limit, nobody knows what was done, what is half-finished, or what is waiting for a person, and there is no single way to make every agent stop.
- **Our approach.** A head-office repository: `AGENTS.md` for the rules, `CLAUDE.md` pointing Claude Code at them, `rules/` for the detail, `queue/` for questions to the owner, `handoffs/` for notes between sessions, and a `PAUSE` file as the stop switch. The kit check gathers facts (a file list) and a pure function judges them.
- **In production?** Yes. Teams keep the same layout, often in a dedicated repository that manages several product repositories, and run the kit check in CI so a repository cannot quietly lose its rules. The stop switch is checked first in every session and every scheduled run.

## Check questions

```question
prompt: Mara wants every agent session at Harbour Analytics to be able to continue from where the last one stopped, even in a different tool. Which two files make that possible?
answer: "The rules in `AGENTS.md`, read first by every agent whatever tool it runs in, and a dated handoff note in `handoffs/` that says what is done, what is in flight and the exact next step."
explanation: >-
  The rules make every session behave the same way; the handoff note carries the state. Neither depends on the
  memory of one chat.
```

```question
prompt: "Why does the kit check report `paused` separately from `ready`, and why does the summary let a pause win?"
answer: >-
  A repository can be complete and still paused on purpose. Ready answers "is the setup there?"; paused answers
  "may anyone work right now?". The second question overrides the first: a complete, paused repository still means
  no work.
explanation: >-
  Mixing the two would let a complete setup hide a stop switch. Safety signals are reported on their own and win.
```

## Further reading

- [Claude Code overview](https://code.claude.com/docs/en/overview)
- [Best practices for Claude Code](https://code.claude.com/docs/en/best-practices)
- [AGENTS.md](https://agents.md/): the open format for instructions to coding agents
- [How Claude remembers your project](https://code.claude.com/docs/en/memory): CLAUDE.md, AGENTS.md and auto memory

**Next:** Module 1 opens the instruction files themselves: what goes in them, which ones apply, and which ones an agent may never change.
