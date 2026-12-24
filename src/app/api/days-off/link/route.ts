import { NextResponse } from "next/server";
import { prisma } from "@/lib/client";
import { generateDayOffCode } from "@/lib/daysOff";
import { requireAdmin } from "@/lib/session";

async function saveCode(dayOffCode: string | null) {
  await prisma.siteSettings.upsert({
    where: { id: 1 },
    update: { dayOffCode },
    create: { id: 1, dayOffCode },
  });
  return NextResponse.json({ code: dayOffCode });
}

// Admin: turn the form on, or replace its link. The old link stops working.
export async function POST() {
  try {
    const unauthorized = await requireAdmin();
    if (unauthorized) return unauthorized;
    return await saveCode(generateDayOffCode());
  } catch (error) {
    console.error("[POST /api/days-off/link]", error);
    return NextResponse.json({ error: "Failed to make the link" }, { status: 500 });
  }
}

// Admin: turn the form off. Days off already sent are kept.
export async function DELETE() {
  try {
    const unauthorized = await requireAdmin();
    if (unauthorized) return unauthorized;
    return await saveCode(null);
  } catch (error) {
    console.error("[DELETE /api/days-off/link]", error);
    return NextResponse.json({ error: "Failed to turn off the form" }, { status: 500 });
  }
}
