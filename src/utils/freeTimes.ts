import type { ScheduleEntry, Tutor } from "@/types";
import { toMinutes } from "./availability";
import { WEEKDAYS, toHHMM, type Weekday } from "./centerHours";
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

export interface FreeTimeResult {
  free: FreeTime;
  /** Earliest first; the longer visit first when two start together. */
  fits: Fit[];
  /** Only when nothing fits: that day's nearest shift, if it has any. */
  closest: DayShift | null;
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

/** Every shift on the free time's day, split into the ones that fit and the nearest miss. */
export function matchFreeTime(matches: TutorMatch[], free: FreeTime): FreeTimeResult {
  const fits: Fit[] = [];
  let closest: DayShift | null = null;

  for (const match of matches) {
    for (const slot of match.tutor.schedule) {
      const start = toMinutes(slot.start);
      const end = toMinutes(slot.end);
      if (slot.day !== free.day || start === null || end === null) continue;

      const dayShift: DayShift = { ...match, slot, shift: { start, end } };
      const shared = sharedTime(dayShift.shift, free);
      if (shared && shared.end - shared.start >= MIN_VISIT_MINUTES) {
        fits.push({ ...dayShift, shared });
      } else if (!closest || gap(dayShift.shift, free) < gap(closest.shift, free)) {
        closest = dayShift;
      }
    }
  }

  fits.sort((a, b) => a.shared.start - b.shared.start || b.shared.end - a.shared.end);
  return { free, fits, closest: fits.length > 0 ? null : closest };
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
