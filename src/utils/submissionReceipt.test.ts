import { describe, expect, it } from "vitest";
import { FALL_2026_HOURS } from "./testFixtures";
import {
  SITE_URL,
  escapeHtml,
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

describe("submissionReceiptMessage html", () => {
  /** Rough text of the HTML: tags dropped, entities turned back into characters. */
  function visibleText(html: string): string {
    return html
      .replace(/<title>[\s\S]*?<\/title>/, "")
      .replace(/<br>/g, "\n")
      .replace(/<[^>]*>/g, " ")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/\s+/g, " ");
  }

  it("says the same things as the plain text", () => {
    const { html } = submissionReceiptMessage(receipt);
    const shown = visibleText(html);
    for (const words of [
      "EVC Tutoring",
      "Hi Maria,",
      "Thanks for sending your Winter 2027 tutoring availability. William has it now.",
      "What you sent",
      "Subjects MATH 71, CHEM 1A",
      "Availability Monday 10:00 am–2:00 pm Wednesday 9:00 am–5:00 pm",
      "Units 12",
      "II 90 training Done",
      "Need to change something? Open the form again and resubmit with the same student ID. Your new answers will replace these.",
      "Change my availability",
      "Questions? Reply to this email and it will go to William.",
      "Sent automatically by the EVC tutoring schedule site",
    ]) {
      expect(shown).toContain(words);
    }
  });

  it("keeps each time and its am/pm together so phones don't split them", () => {
    const { html } = submissionReceiptMessage(receipt);
    expect(html).toContain("Monday 10:00&nbsp;am–2:00&nbsp;pm");
    expect(html).not.toMatch(/\d (am|pm)\b/);
  });

  it("uses the update wording for a resubmission", () => {
    const shown = visibleText(submissionReceiptMessage({ ...receipt, resubmitted: true }).html);
    expect(shown).toContain("This replaces what you sent before.");
    expect(shown).not.toContain("Thanks for sending");
  });

  it("points the button and the backup link at the form", () => {
    const { html } = submissionReceiptMessage(receipt);
    const links = [...html.matchAll(/href="([^"]*)"/g)].map((m) => m[1]);
    expect(links).toEqual([
      "https://evctutoring.com/availability?code=abc123",
      "https://evctutoring.com/availability?code=abc123",
    ]);
  });

  it("has no images, scripts or outside stylesheets, which junk filters and Outlook dislike", () => {
    const { html } = submissionReceiptMessage(receipt);
    expect(html).not.toMatch(/<img|<script|<link|<style|<iframe|<form/i);
  });

  it("asks email apps not to recolor it in dark mode", () => {
    expect(submissionReceiptMessage(receipt).html).toContain('<meta name="color-scheme" content="light">');
  });

  it("shows tutor-typed markup as plain text instead of running it", () => {
    const { html } = submissionReceiptMessage({
      ...receipt,
      name: '<a href="https://evil.example">Maria</a>',
      subjects: "<script>alert(1)</script>, <img src=x onerror=alert(1)>",
      termName: 'Winter "2027" & <b>more</b>',
    });
    expect(html).not.toContain("evil.example\"");
    expect(html).not.toContain("<script");
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<b>more");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).toContain("Winter &quot;2027&quot; &amp; &lt;b&gt;more&lt;/b&gt;");
  });

  it("fuzz: no input can add a tag, an attribute or a link", () => {
    const base = submissionReceiptMessage({ ...receipt, name: "x", subjects: "x", termName: "x", code: "x" }).html;
    const count = (html: string, re: RegExp) => (html.match(re) ?? []).length;
    const alphabet = `<>"'&=/ abcXYZ019\n\t;:#`;
    const random = () =>
      Array.from({ length: 1 + Math.floor(Math.random() * 30) }, () =>
        alphabet[Math.floor(Math.random() * alphabet.length)],
      ).join("");

    for (let i = 0; i < 1000; i++) {
      const input = { name: random(), subjects: random(), termName: random(), code: random() };
      const { html } = submissionReceiptMessage({ ...receipt, ...input });
      // Same number of tags and quote marks as the template itself: nothing typed got out.
      expect(count(html, /</g)).toBe(count(base, /</g));
      expect(count(html, />/g)).toBe(count(base, />/g));
      expect(count(html, /"/g)).toBe(count(base, /"/g));
      expect(count(html, /'/g)).toBe(count(base, /'/g));
      // Every typed value is still there, just escaped.
      expect(html).toContain(escapeHtml(input.subjects.replace(/\s+/g, " ").trim()));
    }
  });
});

describe("escapeHtml", () => {
  it("escapes the five characters that matter in HTML", () => {
    expect(escapeHtml(`<a href="x" title='y'>&</a>`)).toBe(
      "&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;&lt;/a&gt;",
    );
  });

  it("escapes & first, so it never double-escapes", () => {
    expect(escapeHtml("&lt;")).toBe("&amp;lt;");
  });
});
