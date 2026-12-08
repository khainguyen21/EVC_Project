/**
 * The email a tutor gets after sending or updating their availability: the
 * same "what you sent" list as the form's thank-you screen, plus the form link
 * so fixing a mistake doesn't mean digging up William's email.
 *
 * Sent as plain text plus a designed HTML version with the same words; each
 * email app shows the one it can. The HTML is tables and inline styles only,
 * because Outlook ignores most modern CSS. Every value goes through escapeHtml,
 * so text a tutor types can never become markup.
 *
 * The student ID and the tutor's notes are never part of it: emails get
 * forwarded and kept.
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

/** Makes any text safe to put inside HTML, including attribute values. */
export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** The campus-sign colors from SchedulePage.module.css. */
const GREEN = "#00674b";
const INK = "#1b2620";
const MUTED = "#55625b";
const RULE = "#dce3df";
const WASH = "#f1f4f2";
const FONT = "Arial,Helvetica,sans-serif";

const CHANGE_TEXT =
  "Need to change something? Open the form again and resubmit with the same student ID. Your new answers will replace these.";
const REPLY_TEXT = "Reply to this email and it will go to William.";
const FOOTER_TEXT =
  "Sent automatically by the EVC tutoring schedule site, because you filled out the tutor availability form.";

export function submissionReceiptMessage(receipt: SubmissionReceipt): {
  subject: string;
  text: string;
  html: string;
} {
  const firstName = oneLine(receipt.name).split(" ")[0];
  const term = oneLine(receipt.termName);
  const url = formUrl(receipt.code);

  const subject = receipt.resubmitted
    ? `Your ${term} tutoring availability was updated`
    : `We got your ${term} tutoring availability`;

  const opening = receipt.resubmitted
    ? `Your ${term} tutoring availability has been updated. This replaces what you sent before.`
    : `Thanks for sending your ${term} tutoring availability. William has it now.`;

  const details: [label: string, lines: string[]][] = [
    ["Subjects", [oneLine(receipt.subjects)]],
    ["Availability", availabilityLines(receipt.availability, receipt.hours)],
    ["Units", [String(receipt.units)]],
    ["II 90 training", [receipt.trainingDone ? "Done" : "Not yet"]],
  ];

  const text = [
    `Hi ${firstName},`,
    "",
    opening,
    "",
    "What you sent",
    ...details.flatMap(([label, lines]) =>
      lines.length === 1 && label !== "Availability"
        ? [`${label}: ${lines[0]}`]
        : [`${label}:`, ...lines.map((line) => `  ${line}`)],
    ),
    "",
    CHANGE_TEXT,
    url,
    "",
    `Questions? ${REPLY_TEXT}`,
    "",
    FOOTER_TEXT,
  ].join("\n");

  const html = receiptHtml({ subject, firstName, opening, details, url });

  return { subject, text, html };
}

/** "10:00 am" never splits across two lines on a narrow phone screen. */
function keepTimesTogether(escaped: string): string {
  return escaped.replace(/(\d) (am|pm)\b/g, "$1&nbsp;$2");
}

function receiptHtml(m: {
  subject: string;
  firstName: string;
  opening: string;
  details: [string, string[]][];
  url: string;
}): string {
  const e = escapeHtml;
  const body = `font-family:${FONT};font-size:15px;line-height:1.55;color:${INK};`;

  const rows = m.details
    .map(([label, lines], i) => {
      const rule = i === 0 ? "" : `border-top:1px solid ${RULE};`;
      return `<tr>
<td valign="top" width="104" style="padding:5px 12px 5px 0;color:${MUTED};${rule}">${e(label)}</td>
<td valign="top" style="padding:5px 0;${rule}">${lines.map((line) => keepTimesTogether(e(line))).join("<br>")}</td>
</tr>`;
    })
    .join("\n");

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${e(m.subject)}</title>
</head>
<body style="margin:0;padding:0;background:${WASH};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;background:${WASH};">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;border-collapse:collapse;background:#ffffff;border:1px solid ${RULE};">
<tr><td style="background:${GREEN};padding:18px 22px;">
<div style="font-family:${FONT};font-size:20px;font-weight:bold;color:#ffffff;">EVC Tutoring</div>
<div style="font-family:${FONT};font-size:13px;color:#cfe6dc;padding-top:2px;">Tutor availability</div>
</td></tr>
<tr><td style="padding:24px 22px 6px;${body}">
<p style="margin:0 0 12px;">Hi ${e(m.firstName)},</p>
<p style="margin:0;">${e(m.opening)}</p>
</td></tr>
<tr><td style="padding:16px 22px 4px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;background:${WASH};border-left:4px solid ${GREEN};">
<tr><td style="padding:14px 14px 6px;font-family:${FONT};font-size:13px;font-weight:bold;letter-spacing:.06em;text-transform:uppercase;color:${GREEN};">What you sent</td></tr>
<tr><td style="padding:0 14px 14px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;font-family:${FONT};font-size:14px;line-height:1.5;color:${INK};">
${rows}
</table>
</td></tr>
</table>
</td></tr>
<tr><td style="padding:22px 22px 4px;${body}">
<p style="margin:0 0 16px;">${e(CHANGE_TEXT)}</p>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
<tr><td style="background:${GREEN};border-radius:6px;">
<a href="${e(m.url)}" style="display:inline-block;padding:12px 22px;font-family:${FONT};font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none;">Change my availability</a>
</td></tr>
</table>
<p style="margin:12px 0 0;font-size:12px;line-height:1.5;color:${MUTED};">Button not working? Copy this link: <a href="${e(m.url)}" style="color:${GREEN};word-break:break-all;">${e(m.url)}</a></p>
</td></tr>
<tr><td style="padding:20px 22px 26px;${body}">
<p style="margin:0;"><b>Questions?</b> ${e(REPLY_TEXT)}</p>
</td></tr>
<tr><td style="padding:14px 22px;border-top:1px solid ${RULE};font-family:${FONT};font-size:12px;line-height:1.5;color:${MUTED};">
${e(FOOTER_TEXT)}
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}
