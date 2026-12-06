export interface ScheduledCheck {
  /** ISO time, such as "2026-03-04T10:00:00.000Z". */
  at: string;
  /** Names the open items, so a fresh session can pick them up without anyone's memory. */
  message: string;
}

export interface CheckState {
  /** A PAUSE file exists at the root of the default branch. */
  paused: boolean;
  /** The rules say continuous mode is on. */
  continuousOn: boolean;
  /** Open work: branches, pull requests, running agents. Empty means nothing is open. */
  openWork: string[];
  /** When the last check started, and whether it marked itself finished. */
  lastStart?: string;
  lastFinished?: boolean;
}

export interface Plan {
  work: boolean;
  create: ScheduledCheck[];
  reason: string;
}

export const MINUTE = 60_000;
export const NEXT_AFTER = 60;
export const BACKUP_AFTER = 30;
export const LOCK_MINUTES = 40;

const iso = (ms: number) => new Date(ms).toISOString();

/** Checks still to come (strictly after now), earliest first. */
export function futureChecks(now: string, scheduled: ScheduledCheck[]): ScheduledCheck[] {
  const t = Date.parse(now);
  return scheduled.filter((c) => Date.parse(c.at) > t).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
}

/** Another check is working: it started less than LOCK_MINUTES ago and has not marked itself finished. */
export function isLocked(now: string, state: CheckState): boolean {
  if (!state.lastStart || state.lastFinished) return false;
  return Date.parse(now) - Date.parse(state.lastStart) < LOCK_MINUTES * MINUTE;
}

/**
 * What a check does when it fires, in this order:
 * 1. paused: no work, schedule nothing ("paused").
 * 2. continuous mode off: no work, schedule nothing ("continuous mode is off").
 * 3. nothing open: no work, schedule nothing ("nothing open: the chain ends").
 * 4. Keep exactly two future checks: with none, create now + NEXT_AFTER and now + NEXT_AFTER + BACKUP_AFTER minutes;
 *    with one, create a backup BACKUP_AFTER minutes after it; with two or more, create nothing.
 *    Each new check's message is "Check: " and the open items joined with ", ".
 * 5. work is false when isLocked ("another check is running: confirm the schedule only"), otherwise true ("work").
 */
export function planChecks(now: string, scheduled: ScheduledCheck[], state: CheckState): Plan {
  if (state.paused) return { work: false, create: [], reason: "paused" };
  if (!state.continuousOn) return { work: false, create: [], reason: "continuous mode is off" };
  if (state.openWork.length === 0) return { work: false, create: [], reason: "nothing open: the chain ends" };
  const future = futureChecks(now, scheduled);
  const message = `Check: ${state.openWork.join(", ")}`;
  const t = Date.parse(now);
  let times: number[] = [];
  if (future.length === 0) times = [t + NEXT_AFTER * MINUTE, t + (NEXT_AFTER + BACKUP_AFTER) * MINUTE];
  else if (future.length === 1) times = [Date.parse(future[0].at) + BACKUP_AFTER * MINUTE];
  const create = times.map((ms) => ({ at: iso(ms), message }));
  return isLocked(now, state)
    ? { work: false, create, reason: "another check is running: confirm the schedule only" }
    : { work: true, create, reason: "work" };
}
