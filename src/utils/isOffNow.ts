import type { CampusNow } from "./availability";

/** Time a tutor will miss on one date, in minutes after midnight (1:00 PM is 780). */
export interface DayOff {
  date: string; // "YYYY-MM-DD", campus time
  start: number;
  end: number;
}

/**
 * Whether the tutor is off at this moment.
 *
 * TODO(Khai): write this one. The tests in isOffNow.test.ts say what it must do.
 * Run only them with: npx vitest run src/utils/isOffNow.test.ts
 *
 * Hints:
 * - A tutor can have several days off. Which array method answers "does at
 *   least one of these match?"
 * - Two things must be true for a day off to match: the date and the time.
 * - Look at getSlotStatus in availability.ts for how it treats the end time.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function isOffNow(daysOff: DayOff[], now: CampusNow): boolean {
  return false;
}
