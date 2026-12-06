# Scheduled checks with a backup

## Concept

A repository cannot start an agent. Something outside it has to: a person, an agent product's scheduler, or a CI workflow on a timer. When Harbour Analytics wants work to continue overnight, it uses **scheduled checks**: a recurring task that starts a fresh session, reads the head office, does the next unblocked work within the rules, writes a handoff, and makes sure the next check is already scheduled before it ends.

The weak point of any chain is a missing link. If one check fails, or never fires, and it was the one that would have scheduled the next, the chain stops silently and the work sits there until someone notices. So every check keeps **exactly two future checks**: the next one, and a **backup** half an hour after it.

```text
10:00  check fires → future checks: none → create 11:00 and 11:30
11:00  check fires → future checks: 11:30 → create backup 12:00
11:30  check fires → another check started 30 min ago and has
       not finished → confirm the schedule only, do no work
```

Why a senior engineer cares: unattended automation fails in two directions. Either it stops without telling anyone, or it multiplies and runs over itself. Both are scheduling bugs, and both are prevented by a few invariants you can test.

## Theory

**The order of a check.** Every check, before anything else:

1. **PAUSE first.** If `PAUSE` exists at the root of the default branch on the remote (not in the check's own clone, which may be stale), do no work, schedule nothing, report that the head office is paused. Removing `PAUSE` does not restart the chain by itself: the owner restarts it.
2. **Is continuous mode on?** Continuous mode is the owner's opt-in for this chain of checks: while it is off, nothing runs unattended. The rules file says on or off in one line. If it is off, schedule nothing: turning the line off ends the chain.
3. **Is anything open?** Open work is an uncommitted change or unpushed branch, an open pull request, a running agent, or a deploy waiting for the owner. If nothing is open and nothing is unblocked, the chain ends, and the final check says so in one line.
4. **Keep two future checks.** With none, create the next in an hour and a backup 30 minutes later. With one, create its backup. With two, create nothing. A missed check never breaks the chain, and checks never pile up.
5. **Respect the lock.** If another check started less than 40 minutes ago and has not marked itself finished, this one only confirms the schedule. A long check refreshes its marker, so two checks never work at once.

**Messages name the open items.** Each scheduled check carries a message such as `Check: PR #41, branch agent/export-csv`. The session that fires has no memory of the one that scheduled it; the message and the head office are all it has.

**No turn ends with open work and no future check.** A chat that starts work creates its checks in the same turn, before anything else. A new question from the owner does not close open work: the chat answers it and carries on, or leaves a check that will. "I'll do X next" only counts if a scheduled check names X.

**Costs and caps.** Every check spends usage, even one that finds nothing to do: an hourly check with its backup can be dozens of runs a day. Set a usage or spending cap first, keep agents on the standard model, and keep unattended runs within the level of autonomy the owner has chosen (step 1.3). Nothing is scheduled at all until the owner says yes.

**Where schedules run.** Claude Code offers session loops (`/loop`), desktop scheduled tasks on your own machine, and cloud scheduled tasks that need no machine. A schedule tied to a computer needs that computer awake while work runs; on macOS, `caffeinate -i` in a terminal keeps it awake until stopped.

Source: [Run prompts on a schedule](https://code.claude.com/docs/en/scheduled-tasks).

## Check questions

```question
prompt: A check fires at 11:00. One future check exists, at 11:30. How many does it create, and when?
options:
  - None; one is enough
  - One, a backup at 12:00, 30 minutes after the existing one
  - Two, at 12:00 and 12:30
answer: One, a backup at 12:00, 30 minutes after the existing one
explanation: >-
  The invariant is exactly two future checks. Creating only the missing one keeps the chain alive without letting
  checks multiply.
```

```question
prompt: "Mara creates `PAUSE` in the head office at 02:00 to stop a run that is misbehaving. What does the 02:30 check do?"
answer: >-
  It reads PAUSE from the default branch on the remote, does no work, schedules nothing and reports that the head
  office is paused. The chain stops there until the owner restarts it.
explanation: >-
  The stop switch beats everything, including keeping the chain alive. A check that scheduled its successor while
  paused would make PAUSE a delay, not a stop.
```

```question
prompt: Why does a check read PAUSE and the continuous-mode line from the remote's default branch, not from its own clone?
answer: >-
  Its clone or branch may be stale or modified. The owner's stop switch and settings are authoritative only on the
  default branch on the remote, where the owner changes them.
explanation: >-
  Read safety signals from the source of truth, not from a copy that might lag behind or have been changed by the work
  in progress.
```

```question
prompt: A check fires while the previous one, started 25 minutes ago, is still working. What should it do, and why not just start working too?
answer: >-
  Only confirm the schedule (create any missing future checks) and do no work. Two checks working at once could start
  duplicate agents, conflict on the same branches and double the usage.
explanation: >-
  The lock is a lease: it expires after 40 minutes, so a crashed check cannot block the chain for ever.
```

## Hands-on

Implement the **check planner** in `index.ts`:

- `futureChecks(now, scheduled)`: checks strictly after `now`, earliest first.
- `isLocked(now, state)`: true when `lastStart` is less than `LOCK_MINUTES` before `now` and `lastFinished` is not true.
- `planChecks(now, scheduled, state)`, in this order: paused gives `{ work: false, create: [], reason: "paused" }`; continuous mode off gives reason `continuous mode is off`; no open work gives reason `nothing open: the chain ends`. Otherwise create the missing future checks (none: now + 60 and now + 90 minutes; one: 30 minutes after it; two or more: none), each with the message `Check: ` and the open items joined by `, `, times written with `toISOString()`. Then `work` is false with reason `another check is running: confirm the schedule only` when locked, otherwise true with reason `work`.

## Recap and next

Every check reads PAUSE first, keeps exactly two future checks, names the open work in its message, respects a lock, and lets the chain end when nothing is open. **Next:** step 5.2 handles the moment work stops on a usage limit.
