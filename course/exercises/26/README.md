# Usage limits: resume, don't restart

## Concept

Agent plans come with usage limits, and long-running work hits them. When that happens, every running agent stops mid-task with a message that says when the limit resets, such as this one (the exact wording varies by product and plan):

```text
You've hit your 5-hour limit · resets 3:40pm
```

Without a routine, this means a wasted evening: the agents stop at six, nobody is watching, and the work sits idle until someone notices the next morning. Harbour Analytics uses a small routine that needs no person at all:

1. Record the exact reset time and which agents stopped, and what each was doing.
2. Schedule **one** wake-up for two minutes after the reset.
3. When it fires, **resume** each stopped agent where it stopped. Never start a fresh duplicate.
4. If the limit still applies, try again 15 minutes later.

Why a senior engineer cares: a limit is a predictable, timed interruption, which makes it an engineering problem with a deterministic answer. Handling it well turns hours of idle time into minutes, without anyone getting up at three in the morning.

## Theory

**Record before you wait.** The first move is to write down, in the head office's progress notes, the reset time with its time zone and the list of stopped agents with their tasks. If the wake-up mechanism itself fails, a person or the next scheduled check can still see exactly what to resume.

**One wake-up, just after the reset.** Two minutes after the stated time gives the limit a moment to clear. Exactly one wake-up: before creating it, look for an existing wake-up at or after the reset, and do nothing if there is one. Several sessions noticing the same limit must not schedule several wake-ups, or the agents get resumed several times over.

**Resume, don't restart.** A resumed agent keeps its context: what it read, what it changed, what it was about to do. A fresh agent with the same brief starts from zero, repeats work, and may collide with the stopped one's half-finished branch. Resume each stopped agent once, skip any that is already running, and never start a duplicate. The wake-up message names each agent and its task, because the session that fires it starts without memory.

**Retry while still limited.** Reset times are approximate and limits can overlap. If the wake-up finds the limit still in force, it schedules another attempt 15 minutes later rather than giving up or retrying in a tight loop.

**The chain keeps going.** Scheduled checks from step 5.1 keep running during the wait. A check that fires before the reset does no work; it only confirms that the resume wake-up exists, and creates it if it is missing. No one is asked: resuming after a limit is routine, not an owner decision.

**Spend less in the first place.** The cheapest limit is the one you do not hit: the standard model for everyday work, a larger model only for critical reviews, one at a time, and an agent cap that matches your plan. Subagents count towards the same limits as the conversation that starts them.

Source: [Create custom subagents](https://code.claude.com/docs/en/sub-agents).

## Check questions

```question
prompt: Three agents stop on a limit that resets at 15:40. Two sessions notice. How many wake-ups should exist afterwards?
options:
  - Two, one per session, for safety
  - One, at 15:42, naming all three agents
  - Three, one per agent
answer: One, at 15:42, naming all three agents
explanation: >-
  Before scheduling, each session checks for an existing wake-up at or after the reset. One wake-up resumes everyone;
  duplicates would resume agents twice and waste usage.
```

```question
prompt: Why resume the stopped agent instead of starting a new agent with the same brief?
answer: >-
  The stopped agent still has its context and its place in the task. A new agent repeats work, may conflict with the
  half-finished branch, and leaves two agents claiming the same workstream.
explanation: >-
  One branch per workstream and no duplicates (Module 2) apply after a limit just as they do any other time.
```

```question
prompt: The wake-up fires at 15:42 but the limit still applies. What happens?
answer: It resumes nobody and schedules another attempt at 15:57, 15 minutes later, repeating until the agents can run.
explanation: >-
  A short, fixed retry interval recovers quickly without hammering the service or giving up on the work.
```

```question
prompt: The limit message gives a time without a time zone. Why does it matter, and what does the routine do?
answer: >-
  The same wall-clock time means different instants in different zones, so a wrong zone wakes the agents hours early
  or late. The routine records the time with the zone the person and the product use (the head office names it) and
  converts it before scheduling.
explanation: >-
  This course's code works in UTC so the tests are deterministic; real code must use the stated zone.
```

## Hands-on

Implement the **resume planner** in `index.ts`. Times are UTC throughout.

- `parseLimitMessage(text)`: read the reset time from a message that contains "hit your … limit" and "resets <time>", ignoring case. `3:40pm`, `9am`, `12:05am` (0:05) and `12pm` (12:00) are 12-hour times; `15:40` is 24-hour. A bare hour with neither minutes nor am/pm, an hour out of range, or any other text gives `null`.
- `nextReset(now, clock)`: that clock time today if it is after `now`, otherwise tomorrow, as an ISO string.
- `planWakeUp(now, limitText, stopped, existing)`: `null` for a text that is not a limit message, or when a wake-up already exists at or after the reset. Otherwise one wake-up `AFTER_RESET` minutes after the reset, with the message `Resume after the usage limit: <id> (<task>); <id> (<task>)`.
- `onWake(now, stillLimited, stopped, running)`: still limited gives no resumes and `retryAt` `RETRY` minutes from now. Otherwise resume each stopped agent's id once, in order, skipping any already running, with `retryAt: null`.

## Recap and next

Record the reset and the stopped agents, schedule exactly one wake-up just after the reset, resume rather than restart, and retry every 15 minutes while still limited. **Next:** step 5.3 writes the handoff note that lets any session continue.
