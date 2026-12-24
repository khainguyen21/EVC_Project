import { z } from "zod";
import type { ScheduleEntry, Term } from "@/types";
import { toMinutes, type CampusNow } from "./availability";
import { SLOT_MINUTES, toHHMM } from "./centerHours";
import { formatTime } from "./formatTime";
import type { DayOff } from "./isOffNow";
import { getCampusStatus } from "./term";

export type { DayOff };

/** How far ahead a tutor can plan a day off. */
export const WEEKS_AHEAD = 8;

/** The public schedule only shows days off this close, so each weekday means one date. */
export const PUBLIC_DAYS = 7;

/** One of a tutor's shifts on a real date, e.g. Thursday, January 14, 1:00-4:00 PM. */
export interface DatedShift {
  date: string;
  start: number;
  end: number;
  location: string;
}

/** A day off as saved: the part of one dated shift the tutor will miss. */
export interface SavedDayOff extends DatedShift {
  id: number;
  shiftStart: number;
}

const DAY_MS = 86_400_000;
const utc = (isoDate: string) => new Date(`${isoDate}T00:00:00Z`);

/** Calendar math on the date alone, so no timezone or clock change can shift it. */
export function addDays(isoDate: string, days: number): string {
  return new Date(utc(isoDate).getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

export function weekdayOf(isoDate: string): string {
  return utc(isoDate).toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });
}

/** "2027-01-14" → "Thu, Jan 14" */
export function shortDay(isoDate: string): string {
  return utc(isoDate).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

/** "1:00 PM – 4:00 PM" */
export function timeRange({ start, end }: { start: number; end: number }): string {
  return `${formatTime(toHHMM(start))} – ${formatTime(toHHMM(end))}`;
}

/** "Thu, Jan 14, 1:00 PM – 4:00 PM, MS-112" */
export function describeDayOff(item: DatedShift): string {
  return `${shortDay(item.date)}, ${timeRange(item)}, ${item.location}`;
}

/**
 * A tutor's shifts on real dates, soonest first: today's (until they end) and
 * those in the next eight weeks, leaving out closed days and dates outside the
 * term.
 */
export function upcomingShifts(
  schedule: Pick<ScheduleEntry, "day" | "start" | "end" | "location">[],
  term: Term,
  now: CampusNow,
): DatedShift[] {
  const shifts = new Map<string, DatedShift>();
  for (let i = 0; i < WEEKS_AHEAD * 7; i++) {
    const date = addDays(now.date, i);
    const day = weekdayOf(date);
    if (!getCampusStatus({ day, date, minutes: 0 }, term).open) continue;
    for (const slot of schedule) {
      const start = toMinutes(slot.start);
      const end = toMinutes(slot.end);
      if (slot.day !== day || start === null || end === null || end <= start) continue;
      if (i === 0 && end <= now.minutes) continue;
      // Typed twice on Manage Staff, it's still one shift.
      const key = `${date} ${start}`;
      const same = shifts.get(key);
      if (!same || same.end < end) shifts.set(key, { date, start, end, location: slot.location });
    }
  }
  return [...shifts.values()].sort(
    (a, b) => a.date.localeCompare(b.date) || a.start - b.start,
  );
}

const minute = z.number().int().min(0).max(24 * 60);

export const dayOffRequestSchema = z
  .array(
    z.object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      shiftStart: minute,
      start: minute,
      end: minute,
    }),
  )
  .min(1, "Pick at least one shift.")
  .max(WEEKS_AHEAD * 7, "That's too many shifts at once.");

export type DayOffRequest = z.infer<typeof dayOffRequestSchema>[number];

/**
 * Checks what a tutor sent against their real shifts, since anyone can send
 * anything to a public address. Returns what to save, or a sentence saying
 * what's wrong.
 */
export function checkRequest(
  requests: DayOffRequest[],
  shifts: DatedShift[],
  saved: Pick<SavedDayOff, "date" | "shiftStart">[],
): (DatedShift & { shiftStart: number })[] | string {
  const taken = new Set(saved.map((s) => `${s.date} ${s.shiftStart}`));
  const result: (DatedShift & { shiftStart: number })[] = [];
  for (const request of requests) {
    const key = `${request.date} ${request.shiftStart}`;
    const shift = shifts.find((s) => `${s.date} ${s.start}` === key);
    if (!shift) return "Your shifts have changed. Refresh the page and pick again.";
    if (taken.has(key)) return `You already said you're off on ${shortDay(request.date)}.`;
    if (request.start >= request.end) return "The start time must be before the end time.";
    if (request.start < shift.start || request.end > shift.end) {
      return `Pick times inside your shift on ${shortDay(request.date)}: ${timeRange(shift)}.`;
    }
    taken.add(key);
    result.push({ ...shift, start: request.start, end: request.end, shiftStart: shift.start });
  }
  return result;
}

/** The times the form offers inside a shift: its two ends and every quarter hour between. */
export function timesInside(shift: { start: number; end: number }): number[] {
  const times = [shift.start];
  for (
    let t = (Math.floor(shift.start / SLOT_MINUTES) + 1) * SLOT_MINUTES;
    t < shift.end;
    t += SLOT_MINUTES
  ) {
    times.push(t);
  }
  return [...times, shift.end];
}

/** The day off that touches a weekly shift, from the few days the public list carries. */
export function dayOffFor(
  slot: Pick<ScheduleEntry, "day" | "start" | "end">,
  daysOff: DayOff[] = [],
): DayOff | undefined {
  const start = toMinutes(slot.start);
  const end = toMinutes(slot.end);
  if (start === null || end === null) return undefined;
  return daysOff.find((d) => weekdayOf(d.date) === slot.day && d.start < end && start < d.end);
}

/** "Off Thu, Jan 14", with the times when it's only part of the shift. */
export function dayOffNote(
  slot: Pick<ScheduleEntry, "day" | "start" | "end">,
  daysOff: DayOff[] = [],
): string | null {
  const off = dayOffFor(slot, daysOff);
  if (!off) return null;
  const wholeShift = off.start <= toMinutes(slot.start)! && off.end >= toMinutes(slot.end)!;
  return `Off ${shortDay(off.date)}${wholeShift ? "" : `, ${timeRange(off)}`}`;
}

/** When help really ends today: the shift's end, or earlier if the tutor leaves early. */
export function helpEnds(slot: ScheduleEntry, daysOff: DayOff[] = [], now: CampusNow): string {
  const end = toMinutes(slot.end);
  const leaving = daysOff
    .filter((d) => d.date === now.date && d.start > now.minutes && end !== null && d.start < end)
    .map((d) => d.start);
  return leaving.length > 0 ? formatTime(toHHMM(Math.min(...leaving))) : slot.endTime;
}
