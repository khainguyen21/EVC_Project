import "server-only";
import nodemailer from "nodemailer";
import { dayOffAlertMessage, dayOffReceiptMessage, type DayOffNotice } from "@/utils/dayOffEmail";
import { submissionAlertMessage, type SubmissionAlert } from "@/utils/submissionAlert";
import { submissionReceiptMessage, type SubmissionReceipt } from "@/utils/submissionReceipt";

/**
 * Email goes out through the site's own Gmail account with an app password
 * (see .env.example). Only the live site sends: anywhere else the email is
 * printed to the terminal, so a test submission never reaches William.
 */

type MailEnv = Partial<
  Record<"NODE_ENV" | "GMAIL_USER" | "GMAIL_APP_PASSWORD" | "ALERT_EMAIL" | "DAY_OFF_EMAIL", string>
>;

export type MailTransport = {
  sendMail(message: {
    from: { name: string; address: string };
    to: string;
    replyTo: string;
    subject: string;
    text: string;
    /** A designed version; email apps that can't show it use `text`. */
    html?: string;
  }): Promise<unknown>;
};

export function mailSettings(env: MailEnv) {
  const user = env.GMAIL_USER?.trim();
  // Google shows app passwords in groups of four; the spaces aren't part of it.
  const pass = env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");
  const alertTo = env.ALERT_EMAIL?.trim();
  return user && pass && alertTo ? { user, pass, alertTo } : null;
}

function gmail(user: string, pass: string): MailTransport {
  return nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user, pass },
    // A stuck connection must not hold the request open for minutes.
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
}

type SendResult = "sent" | "printed" | "skipped" | "failed";

/**
 * Sends one email from the site's Gmail. Never throws: the submission is
 * already saved, and a failed email must not undo that. `label` starts every
 * log line, so Vercel's logs say which email it was.
 */
async function send(
  label: string,
  build: (alertTo: string) => {
    to: string;
    replyTo: string;
    subject: string;
    text: string;
    html?: string;
  },
  env: MailEnv,
  transport?: MailTransport,
): Promise<SendResult> {
  if (env.NODE_ENV !== "production") {
    // Outside the live site there may be no settings, so a stand-in address.
    const { subject, text } = build(env.ALERT_EMAIL?.trim() || "William");
    console.info(`[${label}] Not sent outside the live site. It would say:\n${subject}\n\n${text}`);
    return "printed";
  }

  const settings = mailSettings(env);
  if (!settings) {
    console.warn(`[${label}] Not sent: GMAIL_USER, GMAIL_APP_PASSWORD or ALERT_EMAIL is not set.`);
    return "skipped";
  }

  const message = build(settings.alertTo);
  try {
    await (transport ?? gmail(settings.user, settings.pass)).sendMail({
      from: { name: "EVC Tutoring", address: settings.user },
      ...message,
    });
    console.info(`[${label}] Sent: ${message.subject}`);
    return "sent";
  } catch (error) {
    // Only the message: the error object can carry SMTP details we don't want in logs.
    console.error(
      `[${label}] Gmail refused it:`,
      error instanceof Error ? error.message : String(error),
    );
    return "failed";
  }
}

/** Tells William a tutor sent or updated their availability. Replies go to the tutor. */
export function sendSubmissionAlert(
  alert: SubmissionAlert,
  env: MailEnv = process.env,
  transport?: MailTransport,
): Promise<SendResult> {
  return send(
    "submission alert",
    (alertTo) => ({ to: alertTo, replyTo: alert.email, ...submissionAlertMessage(alert) }),
    env,
    transport,
  );
}

/**
 * Gives the tutor a copy of what they sent. Replies go to William (the alert
 * address), since nobody reads the site's own inbox.
 */
export function sendSubmissionReceipt(
  receipt: SubmissionReceipt,
  tutorEmail: string,
  env: MailEnv = process.env,
  transport?: MailTransport,
): Promise<SendResult> {
  return send(
    "tutor receipt",
    (alertTo) => ({ to: tutorEmail, replyTo: alertTo, ...submissionReceiptMessage(receipt) }),
    env,
    transport,
  );
}

/**
 * Tells William a tutor can't make a shift, or can after all. DAY_OFF_EMAIL
 * sends these to other people too, without touching the availability alerts.
 */
export function sendDayOffAlert(
  notice: DayOffNotice,
  env: MailEnv = process.env,
  transport?: MailTransport,
): Promise<SendResult> {
  return send(
    "day off alert",
    (alertTo) => ({
      to: env.DAY_OFF_EMAIL?.trim() || alertTo,
      replyTo: notice.email ?? alertTo,
      ...dayOffAlertMessage(notice),
    }),
    env,
    transport,
  );
}

/** Gives the tutor a copy, which also tells them if someone else used their ID. */
export function sendDayOffReceipt(
  notice: DayOffNotice,
  tutorEmail: string,
  code: string,
  env: MailEnv = process.env,
  transport?: MailTransport,
): Promise<SendResult> {
  return send(
    "day off receipt",
    (alertTo) => ({ to: tutorEmail, replyTo: alertTo, ...dayOffReceiptMessage(notice, code) }),
    env,
    transport,
  );
}
