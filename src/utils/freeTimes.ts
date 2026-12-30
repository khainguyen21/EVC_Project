import type { ScheduleEntry, Tutor } from "@/types";
import { toMinutes, type CampusNow } from "./availability";
import { WEEKDAYS, toHHMM, type Weekday } from "./centerHours";
import { addDays, type DayOff } from "./daysOff";
import { formatTime } from "./formatTime";
import { sharedTime, type TimeRange } from "./timeOverlap";

/** A time the student is free, e.g. Monday 1:00-3:00 PM. */
export interface FreeTime extends TimeRange {
  day: Weekday;
}

/** A tutor who covers what the student picked, and which of their courses did. */
export interface TutorMatch {
  tutor: Tutor;
  courses: string[];
}

/** One tutor's shift on the student's day. */
export interface DayShift extends TutorMatch {
  slot: ScheduleEntry;
  shift: TimeRange;
}

/** A shift the student can go to, and the part they can be there for. */
export interface Fit extends DayShift {
  shared: TimeRange;
}

/** A shift that would fit, except that the tutor is off that day. */
export interface Away extends DayShift {
  off: DayOff;
}

export interface FreeTimeResult {
  free: FreeTime;
  /** Earliest first; the longer visit first when two start together. */
  fits: Fit[];
  /** Usually there at this time, but off on the coming date. Never counted as help. */
  away: Away[];
  /** Only when nothing fits: that day's nearest shift, if it has any. */
  closest: DayShift | null;
  /** Set when campus is closed on the date they would go; the lists are then empty. */
  holiday: { name: string; date: string } | null;
}

/** A shorter visit than this isn't worth the walk. */
export const MIN_VISIT_MINUTES = 30;

/** The time pickers go from 8:00 AM to 8:00 PM in half hours. */
export const PICKER_STEP = 30;
export const PICKER_START = 8 * 60;
export const PICKER_END = 20 * 60;
export const MAX_FREE_TIMES = 6;

const HOUR = 60;

/** Minutes after midnight as a clock time: 840 → "2:00 PM". */
export function formatMinutes(minutes: number): string {
  return formatTime(toHHMM(minutes));
}

/** { start: 840, end: 900 } → "2:00 PM – 3:00 PM" */
export function formatRange({ start, end }: TimeRange): string {
  return `${formatMinutes(start)} – ${formatMinutes(end)}`;
}

/** Minutes between two ranges; 0 when they touch or overlap. */
function gap(a: TimeRange, b: TimeRange): number {
  return Math.max(0, b.start - a.end, a.start - b.end);
}

/** The date the student would go: the coming one, or next week's once today's free time is over. */
export function comingDate(free: FreeTime, now: CampusNow): string {
  const today = new Date(`${now.date}T00:00:00Z`).getUTCDay(); // Sunday is 0
  const days = (WEEKDAYS.indexOf(free.day) + 1 - today + 7) % 7;
  return addDays(now.date, days === 0 && free.end <= now.minutes ? 7 : days);
}

/**
 * The name of the closed day on the date the student would go, such as
 * "Presidents' Day", or null when campus is open that day.
 */
export function comingHoliday(
  free: FreeTime,
  now: CampusNow,
  holidays: { date: string; name: string }[],
): string | null {
  const visitDate = comingDate(free, now);
  const holiday = holidays.find((h) => h.date === visitDate);
  return holiday?.name ?? null;
}

/** The parts of a shift the tutor is really there for. Scraps too short to visit are dropped. */
function hoursHere(shift: TimeRange, offs: DayOff[]): TimeRange[] {
  let parts = [shift];
  for (const off of offs) {
    parts = parts
      .flatMap(({ start, end }) => [
        { start, end: Math.min(end, off.start) },
        { start: Math.max(start, off.end), end },
      ])
      .filter(({ start, end }) => end - start >= MIN_VISIT_MINUTES);
  }
  return parts;
}

const length = ({ start, end }: TimeRange) => end - start;

/** The longest visit the student can make to any of these hours, if one is worth the walk. */
function bestVisit(hours: TimeRange[], free: FreeTime): TimeRange | undefined {
  return hours
    .map((part) => sharedTime(part, free))
    .filter((visit) => visit !== null)
    .filter((visit) => length(visit) >= MIN_VISIT_MINUTES)
    .sort((a, b) => length(b) - length(a))[0];
}

/**
 * Every shift on the free time's day, split into the ones that fit, the ones
 * whose tutor is off that day, and the nearest miss. Without `now` there is no
 * date to check, so days off are ignored.
 */
export function matchFreeTime(
  matches: TutorMatch[],
  free: FreeTime,
  now?: CampusNow,
  holidays: { date: string; name: string }[] = [],
): FreeTimeResult {
  const date = now && comingDate(free, now);
  const name = now && comingHoliday(free, now, holidays);
  if (date && name) {
    return { free, fits: [], away: [], closest: null, holiday: { name, date } };
  }
  const fits: Fit[] = [];
  const away: Away[] = [];
  let closest: DayShift | null = null;

  for (const match of matches) {
    for (const slot of match.tutor.schedule) {
      const start = toMinutes(slot.start);
      const end = toMinutes(slot.end);
      if (slot.day !== free.day || start === null || end === null) continue;

      const dayShift: DayShift = { ...match, slot, shift: { start, end } };
      const offs = (match.tutor.daysOff ?? []).filter(
        (off) => off.date === date && off.start < end && start < off.end,
      );
      const here = hoursHere(dayShift.shift, offs);
      const shared = bestVisit(here, free);
      if (shared) {
        fits.push({ ...dayShift, shared });
        continue;
      }
      if (offs.length > 0 && bestVisit([dayShift.shift], free)) {
        away.push({ ...dayShift, off: offs[0] });
      }
      for (const shift of here) {
        if (!closest || gap(shift, free) < gap(closest.shift, free)) {
          closest = { ...dayShift, shift };
        }
      }
    }
  }

  fits.sort((a, b) => a.shared.start - b.shared.start || b.shared.end - a.shared.end);
  away.sort((a, b) => a.shift.start - b.shift.start);
  return { free, fits, away, closest: fits.length > 0 ? null : closest, holiday: null };
}

/**
 * How sure the list can be about its people: "help" once a course is picked,
 * only "here" before that (a Biology tutor can't help a Chemistry student),
 * and just "match" outside the term, when nobody is there.
 */
export type FitKind = "help" | "here" | "match";

/**
 * "7 people can help". Counts people, not shifts, since one tutor can fit
 * twice; and says people because professors and staff are in the list too.
 */
export function describePeople(fits: Fit[], kind: FitKind): string {
  const people = new Set(fits.map(({ tutor }) => tutor.id ?? tutor.name)).size;
  const one = { help: "1 person can help", here: "1 person is here", match: "1 person matches" };
  const many = { help: "can help", here: "are here", match: "match" };
  return people === 1 ? one[kind] : `${people} people ${many[kind]}`;
}

/** Applies one picker's change, moving the end when it would land before the start. */
export function changeFreeTime(free: FreeTime, change: Partial<FreeTime>): FreeTime {
  const next = { ...free, ...change };
  if (next.end <= next.start) next.end = Math.min(PICKER_END, next.start + HOUR);
  return next;
}

/** The first free time: noon to 2:00 PM on `day`, or on Monday if it's a weekend or not set. */
export function firstFreeTime(day: string | undefined): FreeTime {
  return {
    day: WEEKDAYS.find((d) => d === day) ?? "Monday",
    start: 12 * HOUR,
    end: 14 * HOUR,
  };
}

/** What "Add another time" adds: the weekday after the last one, at the same hours. */
export function nextFreeTime(freeTimes: FreeTime[]): FreeTime {
  const last = freeTimes.at(-1);
  if (!last) return firstFreeTime(undefined);
  const nextDay = WEEKDAYS[(WEEKDAYS.indexOf(last.day) + 1) % WEEKDAYS.length];
  return { ...last, day: nextDay };
}
