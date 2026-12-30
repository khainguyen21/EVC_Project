import "server-only";
import { randomInt } from "node:crypto";
import { after, NextResponse } from "next/server";
import { getActiveTerm } from "@/lib/activeTerm";
import { prisma } from "@/lib/client";
import { sendDayOffAlert, sendDayOffReceipt } from "@/lib/mailer";
import { limitIdGuesses } from "@/lib/rateLimit";
import { sameSecret } from "@/lib/sameSecret";
import { toIsoDate } from "@/lib/terms";
import type { Term } from "@/types";
import { getCampusNow, type CampusNow } from "@/utils/availability";
import {
  WEEKS_AHEAD,
  addDays,
  upcomingShifts,
  type DatedShift,
  type DayOff,
  type SavedDayOff,
} from "@/utils/daysOff";
import { studentIdSchema } from "@/utils/submission";

const CODE_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

/** The key in the day-off link. Long, since one link is meant to last for years. */
export function generateDayOffCode(): string {
  return Array.from({ length: 12 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");
}

export async function getDayOffCode(): Promise<string | null> {
  const settings = await prisma.siteSettings.findUnique({
    where: { id: 1 },
    select: { dayOffCode: true },
  });
  return settings?.dayOffCode ?? null;
}

export async function dayOffCodeWorks(code: unknown): Promise<boolean> {
  return sameSecret(code, (await getDayOffCode()) ?? undefined);
}

type DbDayOff = Omit<SavedDayOff, "date"> & { date: Date };

function toSaved(row: DbDayOff): SavedDayOff {
  const { id, date, shiftStart, start, end, location } = row;
  return { id, date: toIsoDate(date), shiftStart, start, end, location };
}

const refuse = (error: string, status: number) => NextResponse.json({ error }, { status });

export interface DayOffVisitor {
  studentId: string;
  name: string;
  code: string;
  term: Term;
  now: CampusNow;
  shifts: DatedShift[];
  saved: SavedDayOff[];
}

/**
 * The gate for everything a tutor does on the day-off form: the link's code,
 * then a student ID that belongs to a tutor on the public schedule. Returns
 * who they are, or the answer to send back.
 */
export async function findVisitor(
  request: Request,
  body: Record<string, unknown>,
): Promise<DayOffVisitor | NextResponse> {
  if (!(await dayOffCodeWorks(body.code))) {
    return refuse("This link doesn't work any more. Ask William for the new one.", 404);
  }
  const parsed = studentIdSchema.safeParse(body.studentId);
  if (!parsed.success) return refuse(parsed.error.issues[0].message, 400);
  const studentId = parsed.data;

  const result = await limitIdGuesses(request.headers, async () => {
    const rows = await prisma.tutor.findMany({
      where: { studentId, type: "tutor" },
      include: { schedules: true },
      orderBy: { id: "asc" },
    });
    return rows.length > 0 ? rows : null;
  });
  if (!result.allowed) {
    return refuse("Too many IDs that didn't match. Please wait 15 minutes, then try again.", 429);
  }
  if (!result.found) {
    return refuse(
      "We couldn't find any shifts for that student ID. Check the number, or email William instead.",
      404,
    );
  }

  const term = await getActiveTerm();
  if (!term) return refuse("There is no semester running right now. Please email William.", 409);

  const now = getCampusNow();
  const saved = await prisma.dayOff.findMany({
    where: { studentId, date: { gte: new Date(now.date) } },
    orderBy: [{ date: "asc" }, { start: "asc" }],
  });
  return {
    studentId,
    name: result.found[0].name,
    code: String(body.code),
    term,
    now,
    shifts: upcomingShifts(
      result.found.flatMap((t) => t.schedules.map((s) => ({ ...s, day: s.day as never }))),
      term,
      now,
    ),
    saved: saved.map(toSaved),
  };
}

/** Emails William, then the tutor, once the tutor already has their answer. */
export function emailAboutDaysOff(
  { studentId, name, code, now }: DayOffVisitor,
  items: DatedShift[],
  cancelled: boolean,
) {
  after(async () => {
    // Null for a tutor typed in by hand, or if the lookup fails: William's
    // email matters more than the copy.
    const submission = await prisma.availabilitySubmission
      .findFirst({
        where: { studentId, status: { not: "declined" } },
        orderBy: { updatedAt: "desc" },
        select: { email: true },
      })
      .catch(() => null);
    const email = submission?.email ?? null;
    const notice = { name, email, items, today: now.date, cancelled };
    await sendDayOffAlert(notice);
    if (email) await sendDayOffReceipt(notice, email, code);
  });
}

/** Every day off from today on by student ID, for the public schedule. */
export async function publicDaysOff(): Promise<Map<string, DayOff[]>> {
  const byStudent = new Map<string, DayOff[]>();
  try {
    const today = getCampusNow().date;
    const rows = await prisma.dayOff.findMany({
      where: { date: { gte: new Date(today), lt: new Date(addDays(today, WEEKS_AHEAD * 7)) } },
      select: { studentId: true, date: true, start: true, end: true },
      orderBy: [{ date: "asc" }, { start: "asc" }],
    });
    for (const { studentId, date, start, end } of rows) {
      const list = byStudent.get(studentId) ?? [];
      list.push({ date: toIsoDate(date), start, end });
      byStudent.set(studentId, list);
    }
  } catch (error) {
    // The schedule matters more: show it without the days off.
    console.error("[publicDaysOff]", error);
  }
  return byStudent;
}
