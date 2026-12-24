import { NextResponse } from "next/server";
import { prisma } from "@/lib/client";
import { emailAboutDaysOff, findVisitor } from "@/lib/daysOff";
import { allowSubmissionAttempt } from "@/lib/rateLimit";

// Public: a tutor can work after all. Only their own days off, from today on.
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }
    if (!(await allowSubmissionAttempt(request, "day-off:"))) {
      return NextResponse.json(
        { error: "Too many requests. Please try again in an hour, or email William." },
        { status: 429 },
      );
    }
    const visitor = await findVisitor(request, body);
    if (visitor instanceof NextResponse) return visitor;

    const item = visitor.saved.find((s) => s.id === body.id);
    // Already gone counts as done, so a double click isn't an error.
    if (!item) return NextResponse.json({ ok: true });
    const { count } = await prisma.dayOff.deleteMany({
      where: { id: item.id, studentId: visitor.studentId },
    });
    if (count > 0) emailAboutDaysOff(visitor, [item], true);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[POST /api/days-off/cancel]", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again, or email William." },
      { status: 500 },
    );
  }
}
