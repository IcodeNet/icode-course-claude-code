# No secrets: a diff scanner

## Concept

An agent writes code fast, and some of that code talks to databases, clouds and APIs. Sooner or later it will want to paste a key into a config file "just to test", or commit a `.env` file it created along the way. The head office rule is short: **no secrets in the repository, ever**. Tokens, keys, passwords, connection strings and recovery codes stay out of git, and owner actions say *where* a secret goes, never its value.

The second half of the rule matters as much: **if a secret is committed by mistake, it is leaked**. Stop, tell the owner, and the owner rotates it. Removing it in a later commit does not undo anything, because git history keeps it and anyone who fetched the repository has it.

Why a senior engineer cares: a leaked credential is one of the few agent mistakes that can cost real money within minutes. A cheap, local check on every diff, before anything is pushed, catches most of them where they are cheapest to fix.

## Theory

**Where secrets live instead.** In the environment of the process that needs them (local `.env` files that are git-ignored, CI secrets such as `${{ secrets.REPORTS_KEY }}`, a cloud key vault), referenced by name from code: `process.env.REPORTS_KEY`. A committed `.env.example` lists the names with placeholder values, so a newcomer knows what to set.

**Scan what is being added.** A useful scanner looks at the lines a change *adds*, not the whole repository: that is what is about to become history. In a unified diff, `+++ b/<path>` names the file, each `@@ -a,b +c,d @@` header says the next new-file line is `c`, lines starting with `+` are added, lines starting with a space are unchanged context, and lines starting with `-` are removed. The scanner reports the file and new-file line for every hit.

**What to look for.** Two kinds of rule work together:

| Rule | Looks for |
| --- | --- |
| `private-key` | A `-----BEGIN ... PRIVATE KEY-----` header |
| `aws-access-key` | `AKIA` followed by 16 upper-case letters or digits |
| `github-token` | `ghp_`, `gho_`, `ghu_`, `ghs_` or `ghr_` followed by 36 or more letters and digits |
| `connection-string` | `AccountKey=` followed by a long base64 value |
| `password-in-url` | A URL with a password before the `@`, such as `postgres://user:pass@host` |
| `assignment` | `api_key`, `apikey`, `secret`, `password`, `passwd` or `token`, then `:` or `=`, then a value of 8 or more characters |

Known formats are precise; the assignment rule is a broad net. To keep it useful, it ignores placeholders and references: `<your-password>`, `changeme`, `${{ secrets.X }}`, `process.env.X`. Every rule a team adds should come with a test that shows what it must not flag.

**Never print the secret.** A scanner's own output ends up in logs and pull request comments. Report the rule, the file, the line and a short preview (the first four characters), never the value.

**Layers.** Run the scanner before pushing (a hook, or a step in the agent's routine), again in CI, and turn on the platform's secret scanning and push protection as the last line. Each layer catches what the one before missed. Even test files should not contain strings that look like real keys: build fake ones at run time, as this step's tests do.

## Check questions

```question
prompt: An agent commits a cloud API key, notices a minute later, and pushes a second commit that removes it. What now?
options:
  - Nothing; the key is gone from the code
  - Rewrite history to remove the commit, then carry on
  - Stop, tell the owner, and treat the key as leaked so the owner rotates it
answer: Stop, tell the owner, and treat the key as leaked so the owner rotates it
explanation: >-
  The key is in git history and possibly already fetched or scanned by others. Rotation is the only real fix. History
  rewrites are themselves forbidden in the head office, and would not recall copies that already exist.
```

```question
prompt: "Why does the scanner ignore `api_key: ${{ secrets.REPORTS_KEY }}` but flag `api_key: abcd1234efgh`?"
answer: >-
  The first is a reference to where the secret is stored (a CI secret), which is the right pattern. The second is a
  literal value of secret-like length in the file itself.
explanation: >-
  Good scanners know the safe patterns as well as the dangerous ones; otherwise people learn to ignore their noise.
```

```question
prompt: "An owner action in a queue item reads: \"Set the repository secret REPORTS_KEY to sk-live-…\". What is wrong with it?"
answer: >-
  It contains the secret's value. Owner actions say where a secret goes ("add it as the repository secret
  REPORTS_KEY"), and the owner pastes the value from wherever it is kept. The queue item is now a leak and the key
  must be rotated.
explanation: >-
  The head office is a git repository too. Anything written there is history.
```

## Hands-on

Implement the **diff scanner** in `index.ts`. `isPlaceholder` is given.

- `addedLines(diff)`: every added line with its file and new-file line number. `+++ b/<path>` sets the file (strip `b/`); `+++ /dev/null` means a deleted file, so skip its lines. `@@ ... +c,d @@` sets the next new-file line to `c`. `+` lines are added and move the counter; ` ` (space) lines move the counter; `-` lines and `\ No newline at end of file` do not. Ignore `diff`, `index` and `---` header lines.
- `scanLine(text)`: every rule from the table that matches, in table order. For `password-in-url` and `assignment`, `match` is the value (the password, or the assigned value); otherwise the whole match. Skip any hit whose match is a placeholder.
- `scanDiff(diff)`: one finding per hit on an added line, with `preview` set to the first four characters of the match and `…`. Also one `env-file` finding (line 0, empty preview) for each `.env` or `.env.<something>` file that gains lines, except names ending `.example`.

## Recap and next

Secrets live outside the repository and are referenced by name. A committed secret is leaked and gets rotated. Scan the added lines of every diff, report without printing the value, and layer the checks. **Next:** the Module 4 recap.
