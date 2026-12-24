import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  mailSettings,
  sendDayOffAlert,
  sendDayOffReceipt,
  sendSubmissionAlert,
  sendSubmissionReceipt,
  type MailTransport,
} from "./mailer";
import type { SubmissionAlert } from "@/utils/submissionAlert";
import type { SubmissionReceipt } from "@/utils/submissionReceipt";
import { FALL_2026_HOURS } from "@/utils/testFixtures";

const alert: SubmissionAlert = {
  name: "Sam Tutor",
  email: "sam@example.com",
  termName: "Spring 2027",
  resubmitted: false,
  hadShifts: false,
  subjects: "MATH 63",
  units: 12,
  flags: [],
};

const receipt: SubmissionReceipt = {
  name: "Sam Tutor",
  termName: "Spring 2027",
  code: "abc123",
  resubmitted: false,
  subjects: "MATH 63",
  availability: [{ day: "Monday", allDay: false, start: "10:00", end: "14:00" }],
  hours: FALL_2026_HOURS,
  units: 12,
  trainingDone: true,
};

const env = {
  NODE_ENV: "production",
  GMAIL_USER: "site@example.com",
  GMAIL_APP_PASSWORD: "abcd efgh ijkl mnop",
  ALERT_EMAIL: "boss@example.edu",
} as const;

function fakeTransport(result: "ok" | Error = "ok") {
  const sendMail = vi.fn(async () => {
    if (result instanceof Error) throw result;
    return { messageId: "<1@example.com>" };
  });
  const transport: MailTransport = { sendMail };
  return { transport, sendMail };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("mailSettings", () => {
  it("reads the three settings and drops the spaces Google shows in app passwords", () => {
    expect(mailSettings(env)).toEqual({
      user: "site@example.com",
      pass: "abcdefghijklmnop",
      alertTo: "boss@example.edu",
    });
  });

  it.each(["GMAIL_USER", "GMAIL_APP_PASSWORD", "ALERT_EMAIL"] as const)(
    "is null when %s is missing or blank",
    (key) => {
      expect(mailSettings({ ...env, [key]: undefined })).toBeNull();
      expect(mailSettings({ ...env, [key]: "   " })).toBeNull();
    },
  );
});

describe("sendSubmissionAlert", () => {
  it("sends from the site's Gmail to William, with replies going to the tutor", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    const { transport, sendMail } = fakeTransport();
    await expect(sendSubmissionAlert(alert, env, transport)).resolves.toBe("sent");
    expect(sendMail).toHaveBeenCalledTimes(1);
    expect(sendMail).toHaveBeenCalledWith({
      from: { name: "EVC Tutoring", address: "site@example.com" },
      to: "boss@example.edu",
      replyTo: "sam@example.com",
      subject: "New availability: Sam Tutor (Spring 2027)",
      text: expect.stringContaining("Sam Tutor sent their availability"),
    });
    // William's alert stays plain text.
    expect((sendMail.mock.calls as unknown[][])[0]?.[0]).not.toHaveProperty("html");
  });

  it("only prints the email outside production, so test runs never reach William", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const { transport, sendMail } = fakeTransport();
    const result = await sendSubmissionAlert(alert, { ...env, NODE_ENV: "development" }, transport);
    expect(result).toBe("printed");
    expect(sendMail).not.toHaveBeenCalled();
    expect(String(info.mock.calls[0]?.[0])).toContain("New availability: Sam Tutor");
  });

  it("skips quietly when a setting is missing", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { transport, sendMail } = fakeTransport();
    const result = await sendSubmissionAlert(alert, { ...env, ALERT_EMAIL: undefined }, transport);
    expect(result).toBe("skipped");
    expect(sendMail).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("never throws when Gmail refuses, and never logs the password", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const { transport } = fakeTransport(new Error("Invalid login: 535-5.7.8"));
    await expect(sendSubmissionAlert(alert, env, transport)).resolves.toBe("failed");
    expect(error).toHaveBeenCalledTimes(1);
    const logged = JSON.stringify(error.mock.calls);
    expect(logged).toContain("535-5.7.8");
    expect(logged).not.toContain("abcd");
  });
});

describe("sendSubmissionReceipt", () => {
  it("sends from the site's Gmail to the tutor, with replies going to William", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    const { transport, sendMail } = fakeTransport();
    await expect(sendSubmissionReceipt(receipt, "sam@example.com", env, transport)).resolves.toBe(
      "sent",
    );
    expect(sendMail).toHaveBeenCalledTimes(1);
    expect(sendMail).toHaveBeenCalledWith({
      from: { name: "EVC Tutoring", address: "site@example.com" },
      to: "sam@example.com",
      replyTo: "boss@example.edu",
      subject: "We got your Spring 2027 tutoring availability",
      text: expect.stringContaining("Hi Sam,"),
      html: expect.stringContaining("Change my availability"),
    });
  });

  it("only prints the receipt outside production, so test runs never reach a tutor", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const { transport, sendMail } = fakeTransport();
    const result = await sendSubmissionReceipt(
      receipt,
      "sam@example.com",
      { NODE_ENV: "development" },
      transport,
    );
    expect(result).toBe("printed");
    expect(sendMail).not.toHaveBeenCalled();
    expect(String(info.mock.calls[0]?.[0])).toMatch(/^\[tutor receipt\] Not sent/);
    expect(String(info.mock.calls[0]?.[0])).toContain("We got your Spring 2027");
  });

  it("skips when William's address is missing, since replies would have nowhere to go", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { transport, sendMail } = fakeTransport();
    const result = await sendSubmissionReceipt(
      receipt,
      "sam@example.com",
      { ...env, ALERT_EMAIL: undefined },
      transport,
    );
    expect(result).toBe("skipped");
    expect(sendMail).not.toHaveBeenCalled();
    expect(String(warn.mock.calls[0]?.[0])).toMatch(/^\[tutor receipt\]/);
  });

  it("never throws when Gmail refuses, and never logs the password", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const { transport } = fakeTransport(new Error("550 No such user"));
    await expect(
      sendSubmissionReceipt(receipt, "typo@example.com", env, transport),
    ).resolves.toBe("failed");
    const logged = JSON.stringify(error.mock.calls);
    expect(logged).toContain("[tutor receipt] Gmail refused it:");
    expect(logged).toContain("550 No such user");
    expect(logged).not.toContain("abcd");
  });

  it("logs the subject but never the tutor's address when it sends", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const { transport } = fakeTransport();
    await sendSubmissionReceipt(receipt, "sam@example.com", env, transport);
    const logged = JSON.stringify(info.mock.calls);
    expect(logged).toContain("[tutor receipt] Sent: We got your Spring 2027");
    expect(logged).not.toContain("sam@example.com");
  });
});

describe("day off emails", () => {
  const notice = {
    name: "Sam Tutor",
    email: "sam@example.com",
    items: [{ date: "2027-03-04", start: 780, end: 960, location: "MS-112" }],
    today: "2027-03-01",
    cancelled: false,
  };

  it("go to the alert address, or to DAY_OFF_EMAIL when it's set", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    const first = fakeTransport();
    await sendDayOffAlert(notice, env, first.transport);
    expect(first.sendMail).toHaveBeenCalledWith(
      expect.objectContaining({ to: "boss@example.edu", replyTo: "sam@example.com" }),
    );
    const second = fakeTransport();
    await sendDayOffAlert(notice, { ...env, DAY_OFF_EMAIL: "a@example.edu, b@example.edu" }, second.transport);
    expect(second.sendMail).toHaveBeenCalledWith(
      expect.objectContaining({ to: "a@example.edu, b@example.edu" }),
    );
  });

  it("the tutor's copy replies to William", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    const { transport, sendMail } = fakeTransport();
    await sendDayOffReceipt(notice, "sam@example.com", "abc", env, transport);
    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({ to: "sam@example.com", replyTo: "boss@example.edu" }),
    );
  });
});
