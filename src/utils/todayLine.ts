import type { CampusNow } from "./availability";

/**
 * "Today is Wednesday, December 30, 2026". The date is already the campus one,
 * so it is read as plain numbers at noon UTC and no time zone can shift it.
 * \u00a0 is a space that can't wrap, so a phone never splits "September 30".
 */
export function todayLine({ day, date }: CampusNow): string {
  const [year, month, dayOfMonth] = date.split("-").map(Number);
  const monthName = new Date(Date.UTC(year, month - 1, dayOfMonth, 12))
    .toLocaleDateString("en-US", { month: "long", timeZone: "UTC" });
  return `Today is ${day}, ${monthName}\u00a0${dayOfMonth},\u00a0${year}`;
}
