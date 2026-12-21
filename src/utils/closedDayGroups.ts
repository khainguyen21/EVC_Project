// The Terms page shows a run of closed days with the same name (Spring Break,
// Winter break) as one pill with a date range, instead of one pill per day.
// Each day is still its own row in the database, since "is tutoring closed
// today?" is asked one date at a time.

import { formatTermDate } from "./term";

export interface ClosedDayGroup<T> {
  name: string;
  /** YYYY-MM-DD of the first and last day */
  start: string;
  end: string;
  days: T[];
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** True when every day strictly between `a` and `b` is a Saturday or Sunday. */
function onlyWeekendBetween(a: string, b: string): boolean {
  const end = Date.parse(`${b}T00:00:00Z`);
  for (let t = Date.parse(`${a}T00:00:00Z`) + DAY_MS; t < end; t += DAY_MS) {
    const day = new Date(t).getUTCDay();
    if (day !== 0 && day !== 6) return false;
  }
  return true;
}

const sameName = (a: string, b: string) =>
  a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * Days with the same name and no school day between them, oldest first.
 * A weekend in the middle doesn't break a run: Friday and the Monday after
 * stay together (Presidents' Day).
 */
export function groupClosedDays<T extends { name: string; date: string }>(
  days: T[],
): ClosedDayGroup<T>[] {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  const groups: ClosedDayGroup<T>[] = [];
  for (const day of sorted) {
    const last = groups.at(-1);
    if (
      last &&
      sameName(last.name, day.name) &&
      day.date > last.end &&
      onlyWeekendBetween(last.end, day.date)
    ) {
      last.days.push(day);
      last.end = day.date;
    } else {
      groups.push({ name: day.name, start: day.date, end: day.date, days: [day] });
    }
  }
  return groups;
}

/**
 * "March 22nd – 26th, 2027", "November 30th – December 4th, 2026",
 * "December 23rd, 2026 – January 1st, 2027", or one date when they match.
 */
export function formatDateRange(start: string, end: string): string {
  if (start === end) return formatTermDate(start);
  const [first, last] = [formatTermDate(start), formatTermDate(end)];
  // formatTermDate gives "Month Dayth, Year".
  const [firstMonthDay] = first.split(", ");
  const [lastMonthDay, lastYear] = last.split(", ");
  if (start.slice(0, 4) !== end.slice(0, 4)) return `${first} – ${last}`;
  if (start.slice(5, 7) !== end.slice(5, 7)) {
    return `${firstMonthDay} – ${lastMonthDay}, ${lastYear}`;
  }
  return `${firstMonthDay} – ${lastMonthDay.split(" ")[1]}, ${lastYear}`;
}
