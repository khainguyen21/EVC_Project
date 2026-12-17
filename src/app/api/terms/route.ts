import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/client";
import { getSession } from "@/lib/session";
import { TERM_INCLUDE, isoDateSchema, serializeTerm } from "@/lib/terms";
import type { AdminTerm } from "@/types";
import { evcClosedDays } from "@/utils/evcClosedDays";

const createTermSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required"),
    startDate: isoDateSchema,
    endDate: isoDateSchema,
    isActive: z.boolean().optional().default(false),
  })
  .refine((t) => t.startDate <= t.endDate, {
    message: "End date must be on or after the start date",
    path: ["endDate"],
  });

// Admin: every term, newest first, and the last term published from the
// planner, whose student tutors are the ones on the public schedule.
export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [terms, lastPublication] = await Promise.all([
      prisma.term.findMany({
        include: { ...TERM_INCLUDE, _count: { select: { submissions: true } } },
        orderBy: { startDate: "desc" },
      }),
      prisma.publication.findFirst({
        orderBy: { createdAt: "desc" },
        select: { termId: true },
      }),
    ]);

    // Admin-only fields ride alongside the public shape (see AdminTerm).
    const adminTerms: AdminTerm[] = terms.map((term) => ({
      ...serializeTerm(term),
      availabilityCode: term.availabilityCode,
      submissionCount: term._count.submissions,
    }));

    return NextResponse.json({
      terms: adminTerms,
      publishedTermId: lastPublication?.termId ?? null,
    });
  } catch (error) {
    console.error("[GET /api/terms]", error);
    return NextResponse.json(
      { error: "Failed to fetch terms" },
      { status: 500 },
    );
  }
}

// Admin: create a term. Activating it deactivates whichever term was active.
// It starts with the building hours of the latest term and with EVC's closed
// days that fall in its dates; William changes either on the Terms page.
export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const validation = createTermSchema.safeParse(await request.json());
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.issues[0]?.message ?? "Invalid term" },
        { status: 400 },
      );
    }

    const { name, startDate, endDate, isActive } = validation.data;

    const term = await prisma.$transaction(async (tx) => {
      // Only one term may be active at a time.
      if (isActive) {
        await tx.term.updateMany({
          where: { isActive: true },
          data: { isActive: false },
        });
      }
      const last = await tx.term.findFirst({
        orderBy: { startDate: "desc" },
        select: { buildingHours: { select: { building: true, day: true, open: true, close: true } } },
      });
      return tx.term.create({
        data: {
          name,
          startDate: new Date(startDate),
          endDate: new Date(endDate),
          isActive,
          buildingHours: { create: last?.buildingHours ?? [] },
          holidays: {
            create: evcClosedDays(startDate, endDate).map((day) => ({
              name: day.name,
              date: new Date(day.date),
            })),
          },
        },
        include: TERM_INCLUDE,
      });
    });

    return NextResponse.json({ term: serializeTerm(term) }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/terms]", error);
    return NextResponse.json(
      { error: "Failed to create term" },
      { status: 500 },
    );
  }
}
