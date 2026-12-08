import { after, NextResponse } from "next/server";
import { prisma } from "@/lib/client";
import { sendSubmissionAlert, sendSubmissionReceipt } from "@/lib/mailer";
import { allowSubmissionAttempt } from "@/lib/rateLimit";
import { toBuildingHours } from "@/utils/centerHours";
import {
  submissionFlags,
  submissionSchema,
  toResubmissionData,
  toSubmissionData,
} from "@/utils/submission";

// Public: a tutor sends their availability through the link William emailed.
// No login; the term code in the link is the gate.
export async function POST(request: Request) {
  try {
    let body: Record<string, unknown>;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    if (!(await allowSubmissionAttempt(request))) {
      return NextResponse.json(
        { error: "Too many submissions. Please try again in an hour." },
        { status: 429 },
      );
    }

    // Honeypot: a field people never see. Bots that fill it get a success
    // response so they have no reason to try again, and nothing is saved.
    if (typeof body.website === "string" && body.website.trim() !== "") {
      return NextResponse.json({ ok: true, resubmitted: false });
    }

    const code = typeof body.code === "string" ? body.code.trim() : "";
    const term = code
      ? await prisma.term.findUnique({
          where: { availabilityCode: code },
          include: { buildingHours: true },
        })
      : null;
    if (!term) {
      return NextResponse.json(
        {
          error:
            "This form is closed or your link is incomplete. Use the link from William's email.",
        },
        { status: 404 },
      );
    }

    const hours = toBuildingHours(term.buildingHours);
    const validation = submissionSchema(hours).safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.issues[0]?.message ?? "Invalid submission" },
        { status: 400 },
      );
    }
    const input = validation.data;
    const key = { termId: term.id, studentId: input.studentId };

    const existing = await prisma.availabilitySubmission.findUnique({
      where: { termId_studentId: key },
      select: { _count: { select: { shifts: true } } },
    });

    const hadShifts = (existing?._count.shifts ?? 0) > 0;

    // Same student, same term: the new submission replaces the old one.
    await prisma.availabilitySubmission.upsert({
      where: { termId_studentId: key },
      create: { ...key, ...toSubmissionData(input, hours) },
      update: toResubmissionData(input, hours, new Date(), hadShifts),
    });

    // Emails William, then the tutor, once the tutor already has their answer,
    // so Gmail being slow or down never delays or fails the submission.
    after(async () => {
      await sendSubmissionAlert({
        name: input.name,
        email: input.email,
        termName: term.name,
        resubmitted: existing !== null,
        hadShifts,
        subjects: input.subjects,
        units: input.units,
        flags: submissionFlags({ units: input.units, subjectsRaw: input.subjects }),
      });
      await sendSubmissionReceipt(
        {
          name: input.name,
          termName: term.name,
          code,
          resubmitted: existing !== null,
          subjects: input.subjects,
          availability: input.availability,
          hours,
          units: input.units,
          trainingDone: input.trainingDone,
        },
        input.email,
      );
    });

    return NextResponse.json({ ok: true, resubmitted: existing !== null });
  } catch (error) {
    console.error("[POST /api/availability]", error);
    return NextResponse.json(
      { error: "Something went wrong saving your availability. Please try again." },
      { status: 500 },
    );
  }
}
