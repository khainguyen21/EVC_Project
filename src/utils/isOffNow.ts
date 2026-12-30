import type { CampusNow } from "./availability";

/** Time a tutor will miss on one date, in minutes after midnight (1:00 PM is 780). */
export interface DayOff {
  date: string; // "YYYY-MM-DD", campus time
  start: number;
  end: number;
}

/**
 * Whether the tutor is off at this moment. Like a shift, the start time counts
 * and the end time doesn't: off until 4:00 PM means back at exactly 4:00 PM.
 */
export function isOffNow(daysOff: DayOff[], now: CampusNow): boolean {
  return daysOff.some((d) => {
    return d.date === now.date && now.minutes >= d.start && now.minutes < d.end;
  });
}
