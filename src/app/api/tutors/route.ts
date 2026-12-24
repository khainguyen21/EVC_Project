import { NextResponse } from "next/server";
import { prisma } from "@/lib/client";
import { z } from "zod";
import { touchScheduleTimestamp } from "@/lib/touchSettings";
import { requireAdmin } from "@/lib/session";
import { publicDaysOff } from "@/lib/daysOff";
import { formatTime } from "@/utils/formatTime";
import { sortSchedules } from "@/utils/sortSchedules";

const createTutorSchema = z.object({
  name: z.string().min(1, "Name is required"),
  type: z.enum(["tutor", "professor", "staff"]),
});

export async function GET() {
  try {
    const [tutors, daysOff] = await Promise.all([
      prisma.tutor.findMany({
        include: {
          subjects: true,
          schedules: true,
        },
        orderBy: { name: "asc" },
      }),
      publicDaysOff(),
    ]);

    // Transform DB shape → the shape page.tsx already expects. Every field is
    // named on purpose: anyone can read this, so the student ID must stay out.
    const formatted = tutors.map((tutor) => ({
      id: tutor.id,
      name: tutor.name,
      type: tutor.type,
      subjects: tutor.subjects.map((s) => ({ name: s.name, field: s.field })),
      fields: Array.from(new Set(tutor.subjects.map((s) => s.field))),
      schedule: sortSchedules(tutor.schedules).map((s) => ({
        day: s.day,
        startTime: formatTime(s.start),
        endTime: formatTime(s.end),
        start: s.start,
        end: s.end,
        location: s.location,
      })),
      daysOff: (tutor.studentId && daysOff.get(tutor.studentId)) || [],
    }));

    return NextResponse.json({ tutors: formatted });
  } catch (error) {
    console.error("[GET /api/tutors]", error);
    return NextResponse.json(
      { error: "Failed to fetch tutors" },
      { status: 500 },
    );
  }
}

export async function DELETE() {
  try {
    const unauthorized = await requireAdmin();
    if (unauthorized) return unauthorized;
    // Subjects and schedules cascade-delete via the Prisma schema onDelete: Cascade
    const { count } = await prisma.tutor.deleteMany({});
    await touchScheduleTimestamp();
    return NextResponse.json({ deleted: count });
  } catch (error) {
    console.error("[DELETE /api/tutors]", error);
    return NextResponse.json(
      { error: "Failed to delete all tutors" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const unauthorized = await requireAdmin();
    if (unauthorized) return unauthorized;
    const body = await request.json();
    const validation = createTutorSchema.safeParse(body);

    if (!validation.success) {
      // 400 Bad Request if the JSON doesn't match our Zod schema
      return NextResponse.json(
        { error: validation.error.format() },
        { status: 400 },
      );
    }

    // Insert into Postgres!
    const newTutor = await prisma.tutor.create({
      data: {
        name: validation.data.name,
        type: validation.data.type,
        // Publish's review screen names tutors added by hand since it last ran.
        editedOnManageStaffAt: new Date(),
      },
    });

    await touchScheduleTimestamp();
    return NextResponse.json({ tutor: newTutor }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/tutors]", error);
    return NextResponse.json(
      { error: "Failed to create tutor" },
      { status: 500 },
    );
  }
}
