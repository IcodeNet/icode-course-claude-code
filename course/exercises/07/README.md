# Protected files

## Concept

The files that tell an agent what it may do are the most valuable files in the repository, and the most dangerous for an agent to change. If an agent could edit `AGENTS.md` and merge the edit, every rule in it would be one pull request away from disappearing, and the agent that removed it would be the one that benefits.

So the head office names a set of **protected files**: `AGENTS.md`, `CLAUDE.md`, `SECURITY.md`, `rules/`, `prompts/`, `.claude/`, `.github/`, `package.json` and the like. An agent may propose a change to them in a pull request. Only the owner merges it, at every **level of autonomy**. (The head office records how far agents may act on their own as a numbered level in `rules/autonomy.md`: at level 0 a person merges everything, and higher levels let agents merge reviewed work in named repositories. Only the owner raises the level.)

Why a senior engineer cares: "the agent can change its own rules" is the same bug as "a process can grant itself permissions". You close it once, structurally, and then you never have to trust an agent's judgement about it.

## Theory

**What to protect.** Protect every file that changes what an agent is allowed to do or how its work is checked:

| Protected | Because it controls |
| --- | --- |
| `AGENTS.md`, `CLAUDE.md`, `rules/` | The rules themselves |
| `prompts/` | What scheduled and unattended runs are told to do |
| `.claude/` | Claude Code settings: permissions, hooks, subagents, skills |
| `.github/` | CI workflows, so the checks that judge a change, and code owners |
| `package.json` | Scripts that CI and tools run |
| `SECURITY.md` | How secrets and incidents are handled |

A useful test: if changing the file could make a bad change look good, or let an agent do something it could not do before, protect it.

**Propose, never merge.** Protection does not mean "never touch". Agents notice outdated rules and missing checks, and their proposals are welcome. The rule is about who decides: the agent opens the pull request with what changed and why, and the owner merges it or does not.

**Split mixed changes.** An agent fixing a bug may also want to adjust a CI workflow. If both go in one pull request, the ordinary fix waits for the owner too. Splitting the change into two pull requests, the ordinary one first, keeps small fixes flowing while the protected part waits for the right person. One focused change per pull request is a good rule anyway; protection makes it essential.

**Enforce it where you can.** The rule lives in `AGENTS.md`, but GitHub can back it up: a `CODEOWNERS` file that names the owner for protected paths, together with branch protection that requires a code owner's review, means a protected change cannot merge without them, whoever opens it. Claude Code's permission rules can also deny edits to specific paths outright.

**Patterns.** Protected paths are written as patterns relative to the repository root: an exact file (`AGENTS.md`), a folder (`rules/`), or a glob (`**/*.pem`, any `.pem` file in any folder). The matcher you write uses the same three forms.

## Check questions

```question
prompt: An agent at Harbour Analytics notices that `rules/core.md` still names a test command the team stopped using. What should it do?
options:
  - Edit the file and merge the fix, because it is clearly correct
  - Open a pull request with the fix and an explanation, and leave the merge to the owner
  - Do nothing, because protected files must never be touched
answer: Open a pull request with the fix and an explanation, and leave the merge to the owner
explanation: >-
  Protected files can be changed by proposal. The agent's view that a change is "clearly correct" is exactly the
  judgement the rule does not rely on: the owner decides what the rules say.
```

```question
prompt: Why is `.github/` protected, even though it holds no instructions for agents?
answer: >-
  It holds the CI workflows and code-owner rules that judge every change. An agent that could edit and merge them
  could weaken or skip the checks on its own work, making a bad change look green.
explanation: >-
  Protect the instruments as well as the rules: whatever decides whether work is acceptable must not be changeable by
  the worker whose work it judges.
```

```question
prompt: A pull request changes `src/export.ts`, its test, and `.claude/settings.json`. What does the kit recommend?
answer: >-
  Two pull requests: the source and test change first, which an agent may merge after an independent review and green
  CI, and the settings change separately for the owner to merge.
explanation: >-
  Splitting keeps the ordinary change moving and makes the protected change small and easy for the owner to review.
```

## Hands-on

Implement the **protected-file check** in `index.ts`:

- `matches(path, pattern)`: a pattern ending in `/` matches anything inside that folder; a pattern with `*` is a glob where `*` matches within one segment and `**` followed by `/` matches any number of folders, including none; any other pattern matches that exact path. Escape regular-expression characters such as `.` so they match literally.
- `classifyChange(paths, patterns)`: split the changed paths into `protected` and `ordinary`, keeping their order.
- `planPullRequests(paths, patterns)`: one `PlannedPr` per non-empty group, ordinary first (`mergedBy: "after-review"`), then protected (`mergedBy: "owner"`).

## Recap and next

Protected files hold the rules and the checks; agents propose changes to them and owners merge. Mixed changes are split so ordinary work never waits on the owner. **Next:** the Module 1 recap.
