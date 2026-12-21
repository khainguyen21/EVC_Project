import { NextResponse } from "next/server";
import { prisma } from "@/lib/client";
import { getSession } from "@/lib/session";
import { toIsoDate } from "@/lib/terms";
import { evcClosedDays } from "@/utils/evcClosedDays";

// Admin: add EVC's closed days that fall in a term's dates, for a term made
// before new terms got them. Days already there are left as they are, so
// pressing it twice adds nothing; a day William removed comes back.
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: idStr } = await params;
    const termId = parseInt(idStr, 10);
    if (isNaN(termId)) {
      return NextResponse.json({ error: "Invalid term ID" }, { status: 400 });
    }

    const term = await prisma.term.findUnique({ where: { id: termId } });
    if (!term) {
      return NextResponse.json({ error: "Term not found" }, { status: 404 });
    }

    const days = evcClosedDays(toIsoDate(term.startDate), toIsoDate(term.endDate));
    // skipDuplicates relies on the (termId, date) unique key.
    const { count } = await prisma.holiday.createMany({
      data: days.map((day) => ({
        name: day.name,
        date: new Date(day.date),
        termId,
      })),
      skipDuplicates: true,
    });

    return NextResponse.json({ added: count, found: days.length });
  } catch (error) {
    console.error("[POST /api/terms/[id]/holidays/defaults]", error);
    return NextResponse.json(
      { error: "Failed to add closed days" },
      { status: 500 },
    );
  }
}
