/**
 * The two emails about a day off: one to William, and a copy to the tutor when
 * we have their address. Plain text only, and never the student ID.
 */
import { describeDayOff, shortDay, type DatedShift } from "./daysOff";
import { oneLine } from "./submissionAlert";
import { SITE_URL } from "./submissionReceipt";

export const DAYS_OFF_URL = `${SITE_URL}/admin/days-off`;

export function dayOffFormUrl(code: string): string {
  return `${SITE_URL}/days-off?code=${encodeURIComponent(code)}`;
}

export interface DayOffNotice {
  name: string;
  /** Null for a tutor typed in by hand, who never gave an address. */
  email: string | null;
  items: DatedShift[];
  /** Campus date, so a shift today can say so in the subject. */
  today: string;
  /** The tutor can work after all. */
  cancelled: boolean;
}

const FOOTER = "Sent automatically by the EVC tutoring schedule site.";

function subjectDates(items: DatedShift[], today: string): string {
  const first = `${items[0].date === today ? "TODAY, " : ""}${shortDay(items[0].date)}`;
  return items.length > 1 ? `${items.length} shifts from ${first}` : first;
}

export function dayOffAlertMessage(notice: DayOffNotice): { subject: string; text: string } {
  const name = oneLine(notice.name);
  const { items, cancelled, today } = notice;
  const shifts = items.length === 1 ? "this shift" : "these shifts";
  return {
    subject: `${cancelled ? "Working after all" : "Day off"}: ${name} (${subjectDates(items, today)})`,
    text: [
      cancelled ? `${name} can work ${shifts} after all:` : `${name} can't make ${shifts}:`,
      "",
      ...items.map(describeDayOff),
      "",
      cancelled
        ? "The website no longer shows them as off."
        : "The website shows students that they're off, starting a week before.",
      "",
      "See everyone who is off:",
      DAYS_OFF_URL,
      "",
      ...(notice.email ? [`Reply to this email to write to ${name}.`, ""] : []),
      FOOTER,
    ].join("\n"),
  };
}

export function dayOffReceiptMessage(
  notice: DayOffNotice,
  code: string,
): { subject: string; text: string } {
  const { items, cancelled, today } = notice;
  const first = oneLine(notice.name).split(" ")[0];
  return {
    subject: `${cancelled ? "Day off cancelled" : "Your day off"} (${subjectDates(items, today)})`,
    text: [
      `Hi ${first},`,
      "",
      cancelled ? "You're back on for:" : "We told William you can't make:",
      "",
      ...items.map(describeDayOff),
      "",
      cancelled ? "Changed again? Open the form:" : "Plans changed? Open the form to cancel it:",
      dayOffFormUrl(code),
      "",
      "If you didn't send this, reply to this email and it will go to William.",
      "",
      FOOTER,
    ].join("\n"),
  };
}
