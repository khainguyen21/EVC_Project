// EVC's closed days, so a new term starts with them instead of William typing
// each one in. He can still remove any of them or add others on Terms &
// Holidays.
//
// These are the district's yearly holidays, worked out by rule so nobody has to
// update a list each year. The rules come from the San José-Evergreen district
// holiday schedules for 2024–25, 2025–26 and 2026–27, which they match exactly
// (see the tests). Days that move from year to year with no rule, like Spring
// Break and Professional Development Day, are on the class calendar, not the
// holiday schedule, so William adds those himself.
//
// Only weekdays are listed: tutoring runs Monday to Friday, so a closed
// Saturday changes nothing.

export interface ClosedDay {
  name: string;
  /** YYYY-MM-DD */
  date: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function utc(year: number, month: number, day: number): Date {
  return new Date(Date.UTC(year, month - 1, day));
}

function iso(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

/** 0 = Sunday … 6 = Saturday */
function weekday(date: Date): number {
  return date.getUTCDay();
}

function isWeekend(date: Date): boolean {
  return weekday(date) === 0 || weekday(date) === 6;
}

/** The nth (1-based) given weekday of a month, e.g. the 4th Thursday. */
function nthWeekday(year: number, month: number, day: number, n: number): Date {
  const first = utc(year, month, 1);
  const offset = (day - weekday(first) + 7) % 7;
  return addDays(first, offset + (n - 1) * 7);
}

/** The last given weekday of a month, e.g. the last Monday of May. */
function lastWeekday(year: number, month: number, day: number): Date {
  const last = utc(year, month + 1, 0);
  const offset = (weekday(last) - day + 7) % 7;
  return addDays(last, -offset);
}

/** A fixed-date holiday on a weekend moves to Friday or Monday. */
function observed(year: number, month: number, day: number): Date {
  const date = utc(year, month, day);
  if (weekday(date) === 6) return addDays(date, -1);
  if (weekday(date) === 0) return addDays(date, 1);
  return date;
}

/**
 * Veterans Day. The district moves a Tuesday or Wednesday Nov 11 back to that
 * Monday (Nov 10, 2025 and Nov 9, 2026), keeps a Monday one (2024), and moves
 * a weekend one to Friday or Monday like other holidays. A Thursday or Friday
 * Nov 11 hasn't come up in the schedules we have, so it stays on the day.
 */
function veteransDay(year: number): Date {
  const date = utc(year, 11, 11);
  const day = weekday(date);
  if (day === 2 || day === 3) return addDays(date, 1 - day);
  return observed(year, 11, 11);
}

/** Easter Sunday (Gregorian calendar; the "anonymous" algorithm). */
export function easter(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return utc(year, month, day);
}

const MONDAY = 1;
const THURSDAY = 4;

/**
 * The closed days of the school year that starts in the fall of `fallYear`
 * (July 1 of that year to June 30 of the next). Days that belong together,
 * like the two Presidents' Day days, share a name so they show as one.
 */
export function ruleClosedDays(fallYear: number): ClosedDay[] {
  const spring = fallYear + 1;
  const days: ClosedDay[] = [];
  const add = (name: string, date: Date) => days.push({ name, date: iso(date) });

  add("Independence Day", observed(fallYear, 7, 4));
  add("Labor Day", nthWeekday(fallYear, 9, MONDAY, 1));
  add("Veterans Day", veteransDay(fallYear));
  const thanksgiving = nthWeekday(fallYear, 11, THURSDAY, 4);
  add("Thanksgiving break", thanksgiving);
  add("Thanksgiving break", addDays(thanksgiving, 1));

  // Winter break: seven weekdays off (Christmas Eve, Christmas, Admissions
  // Day, a floating holiday, a board-granted holiday, New Year's Eve and New
  // Year's Day), ending on New Year's Day or the weekday it is taken on.
  const winter: Date[] = [];
  for (let date = observed(spring, 1, 1); winter.length < 7; date = addDays(date, -1)) {
    if (!isWeekend(date)) winter.unshift(date);
  }
  for (const date of winter) add("Winter break", date);

  add("Martin Luther King Jr. Day", nthWeekday(spring, 1, MONDAY, 3));
  // Presidents' Day is the Friday before the third Monday of February, and
  // that Monday.
  const presidents = nthWeekday(spring, 2, MONDAY, 3);
  add("Presidents' Day", addDays(presidents, -3));
  add("Presidents' Day", presidents);
  // Native American Day and Cesar Chavez Day: the Thursday and Friday before
  // Easter (Apr 17–18, 2025; Apr 2–3, 2026; Mar 25–26, 2027).
  const easterSunday = easter(spring);
  add("Native American & Cesar Chavez Day", addDays(easterSunday, -3));
  add("Native American & Cesar Chavez Day", addDays(easterSunday, -2));
  add("Memorial Day", lastWeekday(spring, 5, MONDAY));
  add("Juneteenth", observed(spring, 6, 19));

  return days;
}

/**
 * Every EVC closed day from `startDate` to `endDate` (both YYYY-MM-DD, both
 * included), weekdays only, oldest first, one per date.
 */
export function evcClosedDays(startDate: string, endDate: string): ClosedDay[] {
  if (startDate > endDate) return [];

  // A school year runs July to June; cover every one the term touches.
  const firstFall = Number(startDate.slice(0, 4)) - 1;
  const lastFall = Number(endDate.slice(0, 4));

  const byDate = new Map<string, ClosedDay>();
  for (let year = firstFall; year <= lastFall; year++) {
    for (const day of ruleClosedDays(year)) {
      if (day.date < startDate || day.date > endDate) continue;
      if (isWeekend(new Date(`${day.date}T00:00:00Z`))) continue;
      if (!byDate.has(day.date)) byDate.set(day.date, day);
    }
  }
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}
