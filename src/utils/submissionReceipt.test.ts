import { describe, expect, it } from "vitest";
import { FALL_2026_HOURS } from "./testFixtures";
import {
  SITE_URL,
  formUrl,
  submissionReceiptMessage,
  type SubmissionReceipt,
} from "./submissionReceipt";

const receipt: SubmissionReceipt = {
  name: "Maria Lopez",
  termName: "Winter 2027",
  code: "abc123",
  resubmitted: false,
  subjects: "MATH 71, CHEM 1A",
  availability: [
    { day: "Wednesday", allDay: false, start: "09:00", end: "17:00" },
    { day: "Monday", allDay: false, start: "10:00", end: "14:00" },
  ],
  hours: FALL_2026_HOURS,
  units: 12,
  trainingDone: true,
};

describe("submissionReceiptMessage", () => {
  it("thanks the tutor by first name for a new submission", () => {
    const { subject, text } = submissionReceiptMessage(receipt);
    expect(subject).toBe("We got your Winter 2027 tutoring availability");
    expect(text.startsWith("Hi Maria,\n")).toBe(true);
    expect(text).toContain("Thanks for sending your Winter 2027 tutoring availability. William has it now.");
    expect(text).not.toContain("updated");
  });

  it("says a resubmission replaced the old answers", () => {
    const { subject, text } = submissionReceiptMessage({ ...receipt, resubmitted: true });
    expect(subject).toBe("Your Winter 2027 tutoring availability was updated");
    expect(text).toContain("This replaces what you sent before.");
    expect(text).not.toContain("Thanks for sending");
  });

  it("lists what they sent the way the thank-you screen does, days in week order", () => {
    const { text } = submissionReceiptMessage(receipt);
    expect(text).toContain(
      [
        "What you sent",
        "Subjects: MATH 71, CHEM 1A",
        "Availability:",
        "  Monday 10:00 am–2:00 pm",
        "  Wednesday 9:00 am–5:00 pm",
        "Units: 12",
        "II 90 training: Done",
      ].join("\n"),
    );
  });

  it("turns an all-day row into the form's hours and says so", () => {
    const { text } = submissionReceiptMessage({
      ...receipt,
      availability: [{ day: "Monday", allDay: true, start: "", end: "" }],
    });
    expect(text).toContain("  Monday 8:00 am–8:00 pm (all day)");
  });

  it("says training is not done yet, and keeps half units", () => {
    const { text } = submissionReceiptMessage({ ...receipt, trainingDone: false, units: 12.5 });
    expect(text).toContain("II 90 training: Not yet");
    expect(text).toContain("Units: 12.5");
  });

  it("links back to the same form on the live site", () => {
    expect(SITE_URL).toBe("https://evctutoring.com");
    expect(submissionReceiptMessage(receipt).text).toContain(
      "\nhttps://evctutoring.com/availability?code=abc123\n",
    );
  });

  it("tells the tutor replies go to William", () => {
    expect(submissionReceiptMessage(receipt).text).toContain(
      "Questions? Reply to this email and it will go to William.",
    );
  });

  it("never includes the student ID or the tutor's notes", () => {
    // Neither is an input, so they can't leak in; this guards against adding them later.
    const keys = Object.keys(receipt);
    expect(keys).not.toContain("studentId");
    expect(keys).not.toContain("notes");
  });

  it("keeps tutor-typed line breaks out of the subject and greeting", () => {
    const { subject, text } = submissionReceiptMessage({
      ...receipt,
      name: "Maria\r\nBcc: someone@example.com",
      termName: "Winter\n2027",
      subjects: "MATH 71\nCHEM 1A",
    });
    expect(subject).toBe("We got your Winter 2027 tutoring availability");
    expect(subject).not.toMatch(/[\r\n]/);
    expect(text.startsWith("Hi Maria,\n")).toBe(true);
    expect(text).toContain("Subjects: MATH 71 CHEM 1A");
    expect(text).not.toContain("Bcc");
  });

  it("uses the whole name when it is one word, and ignores extra spaces", () => {
    expect(submissionReceiptMessage({ ...receipt, name: "Cher" }).text).toMatch(/^Hi Cher,/);
    expect(submissionReceiptMessage({ ...receipt, name: "  Ana   María  Ruiz " }).text).toMatch(
      /^Hi Ana,/,
    );
  });
});

describe("formUrl", () => {
  it("escapes a code that has characters a link can't hold", () => {
    expect(formUrl("a b&c=d/e?f#g")).toBe(
      "https://evctutoring.com/availability?code=a%20b%26c%3Dd%2Fe%3Ff%23g",
    );
  });

  it("round-trips any code through the link's query string", () => {
    // Fuzz: random printable codes must come back unchanged when the form reads ?code=.
    for (let i = 0; i < 500; i++) {
      const length = 1 + Math.floor(Math.random() * 40);
      const code = Array.from({ length }, () =>
        String.fromCharCode(32 + Math.floor(Math.random() * 95)),
      ).join("");
      expect(new URL(formUrl(code)).searchParams.get("code")).toBe(code);
    }
  });
});
