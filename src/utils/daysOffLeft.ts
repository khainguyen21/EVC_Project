import type { CampusNow } from "./availability";
import type { DayOff } from "./isOffNow";

/**
 * The days off that aren't over yet, so the schedule stops showing one as soon
 * as its time ends.
 */
export function daysOffLeft(daysOff: DayOff[], now: CampusNow): DayOff[] {
  return daysOff.filter((d) => {
    return (now.date < d.date) || (now.date === d.date && now.minutes < d.end)
  })
}
