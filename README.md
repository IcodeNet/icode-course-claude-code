# Claude Code: agentic engineering

A free, hands-on course from iCode.net Limited on running coding agents the way a well-run engineering team does: instructions they follow, skills and subagents working in parallel, evidence before claims, independent review, safety gates, and checks that keep working unattended. It runs in [Icode Workshop](https://github.com/IcodeNet/Icode-workshop): each step teaches a concept, checks understanding with explained questions, then proves it hands-on with a failing starter, tests and a reference solution.

Across the course you build a small **agent rules kit** in TypeScript for a fictional team, Harbour Analytics: an AGENTS.md linter, a merge gate, an owner-gate router, a diff secret scanner, a check scheduler and more. Every step runs offline: no API key, no cloud account, no cost.

[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/IcodeNet/icode-course-claude-code)

| Module | What you build |
|---|---|
| 0 · Welcome | How the course works, and a kit check |
| 1 · Instructions that agents follow | An AGENTS.md linter, an instruction precedence resolver, protected-file rules |
| 2 · Skills, subagents and parallel work | A skill picker, brief validation, and a slot scheduler that keeps agents off each other's files |
| 3 · Evidence and review loops | A status-ladder validator and a merge gate |
| 4 · Safety for agents | Outside content treated as data, owner gates, a diff secret scanner |
| 5 · Running unattended | Scheduled checks with a backup, usage-limit resume, handoff notes |

Each module ends with a recap and further reading.

## Learner quick start

Runs on your own machine, or in a GitHub codespace.

**Prerequisites:** Node.js 22.13 or later, with npm, and Git.

```sh
cd course
npm run setup   # installs the pinned Icode engine and the course dependencies
npm start       # opens the workshop at http://127.0.0.1:5173
```

Pick a lesson, edit **Your code**, then **Run tests**. Your work and progress are saved in `course/.workshop/` (git-ignored); **Reset your code to the starter** restores the starter and keeps a backup.

To update, run `git pull && npm start` in `course/`. Every course command except `npm run setup` checks the engine checkout in `course/.icode/engine` against the pin in `course/icode/engine.json`, and moves it there first when they differ. Local changes in the engine checkout are never discarded. `ICODE_SKIP_ENGINE_CHECK=1` runs the engine as it is, with a warning, and `ICODE_ENGINE_DIR=/path/to/Icode-workshop` uses a local engine checkout instead.

### Run it in the cloud (GitHub Codespaces)

[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/IcodeNet/icode-course-claude-code)

The dev container comes with Node.js 22 and Git. When the codespace is created it runs `cd course && npm run setup`; each time a client attaches, the workshop starts in a terminal of its own and opens in a browser tab (port 5173, labelled **Workshop**). If it doesn't start, run `cd course && npm start`. Keep the forwarded ports private, the default. If a lesson app or diagram stays blank, open the **Workshop sandbox** port (4318) once from the **Ports** panel, then reload the workshop.

A codespace runs under your own GitHub account and uses its monthly allowance ([how Codespaces use is measured](https://docs.github.com/en/billing/concepts/product-billing/github-codespaces)). Stop it when you take a break and delete it when you finish, after pushing your work: your progress in `course/.workshop/` lives in the codespace, not in git.

## Course commands

From `course/`:

| Command | What it does |
|---|---|
| `npm run setup` | Clones the pinned engine into `.icode/engine`, installs it and the course dependencies |
| `npm run doctor` | Checks Node.js, npm and the course dependencies |
| `npm start` | Starts the workshop UI (5173) and its API (4317) |
| `npm run typecheck` | Typechecks every starter and solution |
| `npm run validate` | Checks the course structure, manifests and check questions |
| `npm run certificate -- --name "Your name"` | Issues your certificate of completion once every hands-on step passes (also on the Finish page); `npm run certificate -- --verify <file>` checks one. It is a signed record on your machine: it shows the record is unchanged since it was signed by the key it names (compare its verification code with the one on the printed certificate), not who did the work. A hands-on step counts once its tests pass on Your code in the workbench; runs on the Starter or Solution tab do not count, and recaps have no tests |
| `npm test` | Engine acceptance: every starter fails, every solution passes, and the learner journey works |
| `npm run test:browser` | Drives the real workshop UI in Chromium (`npx playwright install chromium` first) |
| `npm run test:tools` | Unit tests for the runner scripts in `icode/` |

## Continuous integration

`.github/workflows/ci.yml` runs on every push and pull request:

- **verify:** the repository scripts' unit tests (`node --test scripts/*.test.mjs`) and a JSON check of `course.json` and every `lab.json`;
- **course:** setup, doctor, typecheck, the runner scripts' unit tests, validate, engine acceptance and browser acceptance, with the evidence uploaded as the `course-acceptance` artefact.

`.github/workflows/links.yml` checks external links: on pull requests, the links in changed Markdown files (blocking); nightly, every link, with a PR for moved pages and an issue for dead ones. Nothing merges automatically.

## Reporting a problem

In the workshop, the flag in each step header (**Report a problem with this step**) opens a new issue in the course repository with the step, track and versions filled in. You can also open one from [Issues](https://github.com/IcodeNet/icode-course-claude-code/issues/new/choose). Never include keys, tokens or connection strings.

## Licence

[MIT](LICENSE), copyright iCode.net Limited. Paid courses replace this licence.
