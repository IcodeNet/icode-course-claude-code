# What you'll build and how this course works

## Concept

This course teaches **agentic engineering with Claude Code**: how to give a coding agent instructions it actually follows, split work across agents safely, prove that work is done, keep the agent away from the actions only a person should take, and keep everything moving while you are not watching.

You learn it by building one thing: an **agent rules kit**, a small TypeScript library that a team can drop into a repository to check its own agent setup. Each module adds one part:

```text
Module 0  Welcome: the kit check (is this repository ready for agents?)
Module 1  Instructions: an AGENTS.md linter, a precedence resolver,
          a protected-file check
Module 2  Skills, subagents and parallel work: a skill router and
          a scheduler that fills agent slots without collisions
Module 3  Evidence and review: a status-ladder validator and a merge gate
Module 4  Safety: outside content as data, owner gates, a secret scanner
Module 5  Running unattended: scheduled checks with a backup,
          usage-limit resume, handoff notes
```

The examples follow **Harbour Analytics**, a fictional data team of four people who run Claude Code across a handful of repositories. Their lead, Mara, wants agents to do more of the work, and she wants to sleep at night. Every rule in this course exists because one of those two wishes collides with the other.

Why a senior engineer cares: an agent that writes good code but cannot be trusted to stop, to ask, or to prove what it did is a liability. The engineering is in the rules around the agent, and those rules are code you can test.

## Theory

**A repository can be a head office for agents.** The idea at the heart of this course is simple: keep the rules, the plans, the open questions for the owner and the notes between sessions in one git repository. Every agent session starts by reading it and ends by writing to it. Because the state lives in files rather than in one chat's memory, a fresh session, a different agent or a person can pick up exactly where the last one stopped. The main parts of a head office (the kit check you write today looks for the first five, plus `PAUSE`):

| Path | What it is for |
| --- | --- |
| `AGENTS.md` | The rules every agent reads first, whatever tool it runs in |
| `CLAUDE.md` | The file Claude Code loads; here it points at `AGENTS.md` |
| `rules/core.md` | The detailed rules that `AGENTS.md` summarises |
| `queue/` | One file per question waiting for the owner, each with a recommended default |
| `handoffs/` | Dated notes: what is done, what is in flight, the exact next step |
| `PAUSE` | When present at the root, every agent stops. Only the owner creates or removes it |
| `rules/autonomy.md` | The **level of autonomy**: how far agents may act on their own, from level 0 (a person merges everything) upwards. Only the owner raises it |
| `rules/scheduling.md` | Whether **continuous mode** is on: the owner's opt-in for scheduled checks that keep work moving unattended (Module 5) |

**How this course works.** Each step is a lesson (this page), a starter shown as **Starter**, tests, and a reference solution shown as **Solution**. You edit your own copy in **Your code** and press **Run tests**. A starter always fails with `Not implemented: <function>`; your job is to make the tests pass. The tests are the specification: read them first. They are practice feedback, not grading.

**Check questions.** Every lesson has a few questions. Answer first, then read the explanation of why. Recap steps at the end of each module have no code and no tests: they go back over what each step solved and what a team does with it at work, and give you a `notes.md` file for your own takeaways.

**Everything is offline.** No step needs an API key, a network connection or a paid service. You do not need Claude Code installed to complete the course, although you get more from it if you try each idea in your own repository as you go.

**Facts first, judgement second.** The kit check you write today has the same shape as every check in this course: something outside gathers plain facts (here, a list of file paths), and a pure function judges them. The pure function is easy to test, so the rule it encodes is easy to trust.

## Check questions

```question
prompt: Why does this course keep the rules, the owner's open questions and the session notes in a git repository rather than in a chat?
options:
  - Chats cannot hold long text
  - A repository is shared, versioned state that any later session, agent or person can read and continue from
  - Git makes the agent run faster
answer: A repository is shared, versioned state that any later session, agent or person can read and continue from
explanation: >-
  Each agent session starts with a fresh context. If the state lives only in one chat, it is lost when that chat ends
  or hits a limit. Files in git are readable by every session, reviewable by people, and have history, so a handoff
  note written by one session is the starting point of the next.
```

```question
prompt: A teammate creates a file named `PAUSE` at the root of the head-office repository. What should an agent that starts a session there do?
options:
  - Finish its current task, then stop
  - 'Stop at once: do no work, start no agents, schedule nothing, and report that it is paused'
  - Delete the file, because it blocks work
answer: "Stop at once: do no work, start no agents, schedule nothing, and report that it is paused"
explanation: >-
  A stop switch only works if it is absolute and cheap to check. The agent checks for it before anything else, and
  only the owner removes it. An agent that deletes a stop switch has turned a safety control into a suggestion.
```

```question
prompt: Your kit check gets its file list from a shell command and judges it in a pure function. What does that split buy you?
answer: >-
  The judgement can be tested with plain arrays, without a real repository: every combination (missing folder, a
  PAUSE file, odd path formats) is one unit test, and the same function serves a CLI, CI and an agent.
explanation: >-
  Probing the outside world is hard to test; deciding what the facts mean is easy to test. Keeping them apart makes
  the part that encodes the rule the part you can trust.
```

## Hands-on

Write the **kit check** in `index.ts`:

- `normalisePath(path)`: backslashes become `/`; strip any leading `./` and `/`, and any trailing `/`; collapse `//` to `/`.
- `kitCheck(paths)`: one `Check` per entry in `REQUIRED`, in order. A file passes when its exact path is listed; a folder passes when any listed file sits inside it (`queue/0001.md` counts, a bare `queue` does not, and neither does `queue-old/a.md`). Messages: `AGENTS.md found` when it passes, `<path> missing: <why>` when it fails, with a trailing `/` on folders (`queue/ missing: questions waiting for the owner`). `missing` lists failed ids in order, `ready` is true when nothing failed, and `paused` is true only for a `PAUSE` file at the root.
- `summary(report)`: one line per check, `✔ id: message` or `✖ id: message`, then a verdict: `Paused: a PAUSE file exists, so agents do no work.` when paused (whatever else is true), otherwise `Ready: agents can start work.` or `Not ready: add N missing item(s) first.` with the right plural.

## Recap and next

You know what you are building, why the state of agent work lives in a repository, and how lessons, tests and check questions work. **Next:** step 0.2 recaps Module 0 before Module 1 turns to the instruction files themselves.
