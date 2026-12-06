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
  // TODO: find "hit your ... limit" and "resets <time>"; a bare hour without am/pm or minutes is not a time.
  throw new Error("Not implemented: parseLimitMessage");
}

/** The next time the clock shows this time, after now: today if it is still ahead, otherwise tomorrow. */
export function nextReset(now: string, clock: Clock): string {
  // TODO: Date.UTC for today's candidate; add a day when it is not after now.
  throw new Error("Not implemented: nextReset");
}

/**
 * Schedule one wake-up AFTER_RESET minutes after the reset, unless a wake-up already exists at or after the reset.
 * Message: "Resume after the usage limit: <id> (<task>); <id> (<task>)". A text that is not a limit message plans nothing.
 */
export function planWakeUp(now: string, limitText: string, stopped: StoppedAgent[], existing: WakeUp[]): WakeUp | null {
  // TODO
  throw new Error("Not implemented: planWakeUp");
}

/**
 * When the wake-up fires. Still limited: resume nobody and retry RETRY minutes later. Otherwise resume each stopped
 * agent once, in order, skipping any that is already running; never start a duplicate.
 */
export function onWake(now: string, stillLimited: boolean, stopped: StoppedAgent[], running: string[]): { resume: string[]; retryAt: string | null } {
  // TODO
  throw new Error("Not implemented: onWake");
}
