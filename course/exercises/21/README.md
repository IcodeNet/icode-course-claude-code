# Owner gates

## Concept

Some actions are cheap to undo: an edit, a branch, a pull request. Others are not: money spent, data deleted, a package published, access granted, an e-mail sent to a client, a contract signed. However capable the agent, these wait for a person. The head office calls them **owner gates**, and they apply at every level of autonomy (the numbered level in `rules/autonomy.md` that says how far agents may act on their own; see step 1.3).

The trick is that waiting must not stop the work. When an agent reaches a gated action, it writes one file in `queue/` with the question and a **recommended default**, and carries on with everything else that does not depend on the answer.

```text
queue/0007-create-a-reporting-database.md

# Create a reporting database

Gate: money
Recommended default: No: stay on the free option until the owner
confirms the monthly cost.

The agent carries on with other work while this waits.
```

Why a senior engineer cares: the line between "the agent may" and "a person must" is the most important design decision in an agentic system. Drawing it by category, not by case-by-case judgement, is what makes it hold at three in the morning.

## Theory

**The gates.** Harbour Analytics uses these, in this order of precedence:

| Gate | Covers |
| --- | --- |
| legal | Anything legal, financial or contractual: signing, accepting terms |
| money | Spending money or creating chargeable resources |
| deletion | Deleting branches, repositories, files of record, data |
| publishing | Publishing packages, making a repository public, deploying a site the owner has not signed off |
| permissions | Changing access, roles, branch protection or secrets |
| external-message | Sending anything to people outside the company |
| protected-files | Merging changes to the files that hold the rules (Module 1) |

When several apply, the first one is named; the action waits either way.

**Categories, not judgement.** "Small purchases are fine" or "obviously safe deletions are fine" invite exactly the judgement calls that go wrong. A category rule is easy to follow and easy to audit: a deploy to a signed-off staging site is not gated; a deploy anywhere else is.

**Recommended defaults.** Every queue item carries the option the agent recommends, and that default is the safe one: do not spend, keep rather than delete, keep private, leave access alone, keep the message as a draft. A busy owner can approve the default in seconds, and an owner who says nothing leaves the system safe.

**Platform steps go to the owner as commands.** Some steps an agent simply cannot take (setting a repository secret, changing settings, creating tags). Those go to the owner as one exact command each, one at a time, in a queue item. Owner actions say where a secret goes ("add it as the repository secret `REPORTS_TOKEN`"), never its value.

**Gates in tools, too.** Claude Code lets you require approval for specific tools and commands through permission rules, and skills that send or deploy can be marked so only a person runs them. The classifier you write is the same idea at the level of planned actions.

## Check questions

```question
prompt: An agent wants to create a database that costs £40 a month for a new report. Which is right?
options:
  - Create it, because the report is approved work
  - Create the free tier instead without asking, then upgrade later
  - Add a queue item (gate money) with the recommended default "stay on the free option until the owner confirms", and carry on with other work
answer: Add a queue item (gate money) with the recommended default "stay on the free option until the owner confirms", and carry on with other work
explanation: >-
  Spending is an owner gate at every autonomy level. Writing the question with a safe default lets the owner decide
  quickly, and the agent keeps working on everything that does not depend on the answer.
```

```question
prompt: The agent drafts a summary e-mail for `mara@harbour.example` and another for `ops@client.example`. Which one is gated?
answer: Only the one to ops@client.example. Messages inside the company are not gated; anything sent outside it is.
explanation: >-
  External messages speak for the company and cannot be unsent. The draft for the client waits in the queue as a draft.
```

```question
prompt: Why is "do nothing" usually the recommended default in a queue item?
answer: >-
  Because the default is what happens if the owner is busy or away. A safe default means silence never causes harm,
  and approving it is a one-word answer when the owner does reply.
explanation: >-
  Gates protect against irreversible actions. Their defaults should never be irreversible themselves.
```

## Hands-on

Implement the **owner-gate router** in `index.ts`:

- `classifyAction(action, policy)`: the first gate that applies, in this order: `legal` (kind `sign`); `money` (any `monthlyCost` above 0); `deletion` (kind `delete`); `publishing` (kinds `publish-package` and `make-public`, and `deploy` to a site not in `signedOffSites`, including no site); `permissions` (kind `change-permissions`); `external-message` (kind `send-message` to an address whose domain, ignoring case, is not `companyDomain`, or no address); `protected-files` (kind `merge` touching a protected path: an exact path, or a folder ending in `/` that the path starts with). Otherwise `null`.
- `route(actions, policy)`: keep the order; ungated actions go to `doNow`; gated ones become queue items with the description, the gate and `DEFAULTS[gate]`.
- `queueFileName(n, description)`: `queue/` + a four-digit number + `-` + a slug (lower-case; runs of anything other than letters and digits become one hyphen; no hyphens at the ends) + `.md`.
- `renderQueueItem(item)`: the exact text in the tests.

## Recap and next

Owner gates are categories: legal, money, deletion, publishing, permissions, outside messages and protected files. Gated actions become queue items with a safe default, and the work carries on. **Next:** step 4.3 keeps secrets out of every commit.
