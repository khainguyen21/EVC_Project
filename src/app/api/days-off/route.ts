import { NextResponse } from "next/server";
import { prisma } from "@/lib/client";
import { emailAboutDaysOff, findVisitor, getDayOffCode } from "@/lib/daysOff";
import { allowSubmissionAttempt } from "@/lib/rateLimit";
import { requireAdmin } from "@/lib/session";
import { toIsoDate } from "@/lib/terms";
import { getCampusNow } from "@/utils/availability";
import { checkRequest, dayOffRequestSchema } from "@/utils/daysOff";

// Admin: everyone who is off from today on, and the form link's code.
export async function GET() {
  try {
    const unauthorized = await requireAdmin();
    if (unauthorized) return unauthorized;
    const today = getCampusNow().date;
    const [rows, code] = await Promise.all([
      prisma.dayOff.findMany({
        where: { date: { gte: new Date(today) } },
        orderBy: [{ date: "asc" }, { start: "asc" }, { name: "asc" }],
        select: { id: true, name: true, date: true, start: true, end: true, location: true },
      }),
      getDayOffCode(),
    ]);
    return NextResponse.json({
      today,
      code,
      daysOff: rows.map((row) => ({ ...row, date: toIsoDate(row.date) })),
    });
  } catch (error) {
    console.error("[GET /api/days-off]", error);
    return NextResponse.json({ error: "Failed to load the days off" }, { status: 500 });
  }
}

// Public: a tutor says which shifts they'll miss. The link's code and their
// student ID are the gate (see findVisitor).
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }
    // Each one sends emails, so they are limited too.
    if (!(await allowSubmissionAttempt(request, "day-off:"))) {
      return NextResponse.json(
        { error: "Too many requests. Please try again in an hour, or email William." },
        { status: 429 },
      );
    }
    const visitor = await findVisitor(request, body);
    if (visitor instanceof NextResponse) return visitor;

    const requests = dayOffRequestSchema.safeParse(body.shifts);
    if (!requests.success) {
      return NextResponse.json({ error: requests.error.issues[0].message }, { status: 400 });
    }
    const items = checkRequest(requests.data, visitor.shifts, visitor.saved);
    if (typeof items === "string") {
      return NextResponse.json({ error: items }, { status: 409 });
    }

    // Two clicks at once: the database keeps the first, and only it sends email.
    const created = await prisma.dayOff.createManyAndReturn({
      data: items.map((item) => ({
        studentId: visitor.studentId,
        name: visitor.name,
        ...item,
        date: new Date(item.date),
      })),
      skipDuplicates: true,
      select: { id: true, date: true, shiftStart: true, start: true, end: true, location: true },
    });
    const saved = created.map((row) => ({ ...row, date: toIsoDate(row.date) }));
    if (saved.length > 0) emailAboutDaysOff(visitor, saved, false);
    return NextResponse.json({ saved });
  } catch (error) {
    console.error("[POST /api/days-off]", error);
    return NextResponse.json(
      { error: "Something went wrong saving your day off. Please try again, or email William." },
      { status: 500 },
    );
  }
}
