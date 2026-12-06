export interface Clock {
  hour: number;
  minute: number;
}

export interface StoppedAgent {
  id: string;
  /** What it was doing, so the resumed agent and any reader know where it stopped. */
  task: string;
}

export interface WakeUp {
  at: string;
  message: string;
}

export const MINUTE = 60_000;
export const AFTER_RESET = 2;
export const RETRY = 15;

/* This course works in UTC so the tests are deterministic. Real code reads the time zone the message states. */

/**
 * Read a usage-limit message such as "You've hit your 5-hour limit · resets 3:40pm" or "... limit, resets 15:40".
 * 12-hour times need am or pm (12am is 0, 12pm is 12); without am or pm the time is 24-hour. Anything else gives null.
 */
export function parseLimitMessage(text: string): Clock | null {
  const m = /hit your .*?limit.*?resets\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i.exec(text);
  if (!m) return null;
  let hour = Number(m[1]);
  const minute = Number(m[2] ?? 0);
  const half = m[3]?.toLowerCase();
  if (half) {
    if (hour < 1 || hour > 12) return null;
    hour = (hour % 12) + (half === "pm" ? 12 : 0);
  } else if (!m[2]) return null;
  if (hour > 23 || minute > 59) return null;
  return { hour, minute };
}

/** The next time the clock shows this time, after now: today if it is still ahead, otherwise tomorrow. */
export function nextReset(now: string, clock: Clock): string {
  const t = new Date(now);
  const candidate = Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate(), clock.hour, clock.minute);
  return new Date(candidate > t.getTime() ? candidate : candidate + 24 * 60 * MINUTE).toISOString();
}

/**
 * Schedule one wake-up AFTER_RESET minutes after the reset, unless a wake-up already exists at or after the reset.
 * Message: "Resume after the usage limit: <id> (<task>); <id> (<task>)". A text that is not a limit message plans nothing.
 */
export function planWakeUp(now: string, limitText: string, stopped: StoppedAgent[], existing: WakeUp[]): WakeUp | null {
  const clock = parseLimitMessage(limitText);
  if (!clock) return null;
  const reset = Date.parse(nextReset(now, clock));
  if (existing.some((w) => Date.parse(w.at) >= reset)) return null;
  return {
    at: new Date(reset + AFTER_RESET * MINUTE).toISOString(),
    message: `Resume after the usage limit: ${stopped.map((a) => `${a.id} (${a.task})`).join("; ")}`,
  };
}

/**
 * When the wake-up fires. Still limited: resume nobody and retry RETRY minutes later. Otherwise resume each stopped
 * agent once, in order, skipping any that is already running; never start a duplicate.
 */
export function onWake(now: string, stillLimited: boolean, stopped: StoppedAgent[], running: string[]): { resume: string[]; retryAt: string | null } {
  if (stillLimited) return { resume: [], retryAt: new Date(Date.parse(now) + RETRY * MINUTE).toISOString() };
  const resume: string[] = [];
  for (const a of stopped) if (!running.includes(a.id) && !resume.includes(a.id)) resume.push(a.id);
  return { resume, retryAt: null };
}
