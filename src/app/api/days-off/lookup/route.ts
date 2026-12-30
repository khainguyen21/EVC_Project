import { NextResponse } from "next/server";
import { findVisitor } from "@/lib/daysOff";

// Public: a tutor's own upcoming shifts, for the day-off form. A POST so the
// student ID never ends up in an address, where browsers and logs keep it.
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }
    const visitor = await findVisitor(request, body);
    if (visitor instanceof NextResponse) return visitor;
    return NextResponse.json({
      firstName: visitor.name.split(" ")[0],
      shifts: visitor.shifts,
      saved: visitor.saved,
    });
  } catch (error) {
    console.error("[POST /api/days-off/lookup]", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}
