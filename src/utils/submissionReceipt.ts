/**
 * The email a tutor gets after sending or updating their availability: the
 * same "what you sent" list as the form's thank-you screen, plus the form link
 * so fixing a mistake doesn't mean digging up William's email.
 *
 * Plain text, like William's alert. The student ID and the tutor's notes are
 * never part of it: emails get forwarded and kept.
 */
import { availabilityLines, type AvailabilityRow } from "./submission";
import type { BuildingHours } from "./centerHours";
import { oneLine } from "./submissionAlert";

/** Always the live site, matching the link William sends tutors. */
export const SITE_URL = "https://evctutoring.com";

export function formUrl(code: string): string {
  return `${SITE_URL}/availability?code=${encodeURIComponent(code)}`;
}

export type SubmissionReceipt = {
  name: string;
  termName: string;
  /** The term's availability code, for the "open the form again" link. */
  code: string;
  resubmitted: boolean;
  subjects: string;
  availability: AvailabilityRow[];
  hours: BuildingHours;
  units: number;
  trainingDone: boolean;
};

export function submissionReceiptMessage(receipt: SubmissionReceipt): {
  subject: string;
  text: string;
} {
  const firstName = oneLine(receipt.name).split(" ")[0];
  const term = oneLine(receipt.termName);

  const subject = receipt.resubmitted
    ? `Your ${term} tutoring availability was updated`
    : `We got your ${term} tutoring availability`;

  const opening = receipt.resubmitted
    ? `Your ${term} tutoring availability has been updated. This replaces what you sent before.`
    : `Thanks for sending your ${term} tutoring availability. William has it now.`;

  const text = [
    `Hi ${firstName},`,
    "",
    opening,
    "",
    "What you sent",
    `Subjects: ${oneLine(receipt.subjects)}`,
    "Availability:",
    ...availabilityLines(receipt.availability, receipt.hours).map((line) => `  ${line}`),
    `Units: ${receipt.units}`,
    `II 90 training: ${receipt.trainingDone ? "Done" : "Not yet"}`,
    "",
    "Need to change something? Open the form again and resubmit with the same student ID. Your new answers will replace these.",
    formUrl(receipt.code),
    "",
    "Questions? Reply to this email and it will go to William.",
    "",
    "Sent automatically by the EVC tutoring schedule site, because you filled out the tutor availability form.",
  ].join("\n");

  return { subject, text };
}
