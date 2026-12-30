import { NextResponse } from "next/server";
import { prisma } from "@/lib/client";
import { requireAdmin } from "@/lib/session";

// Admin: remove a day off, for example one sent by mistake. Sends no email.
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const unauthorized = await requireAdmin();
    if (unauthorized) return unauthorized;
    const id = Number((await params).id);
    if (!Number.isSafeInteger(id)) {
      return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
    }
    await prisma.dayOff.deleteMany({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[DELETE /api/days-off/[id]]", error);
    return NextResponse.json({ error: "Failed to remove the day off" }, { status: 500 });
  }
}
