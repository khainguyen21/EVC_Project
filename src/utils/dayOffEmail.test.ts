import { describe, expect, it } from "vitest";
import { dayOffAlertMessage, dayOffReceiptMessage, type DayOffNotice } from "./dayOffEmail";

const notice: DayOffNotice = {
  name: "Sam Tutor",
  email: "sam@example.com",
  items: [{ date: "2027-03-04", start: 780, end: 960, location: "MS-112" }],
  today: "2027-03-01",
  cancelled: false,
};

describe("day off emails", () => {
  it("tells William who, when and where", () => {
    const { subject, text } = dayOffAlertMessage(notice);
    expect(subject).toBe("Day off: Sam Tutor (Thu, Mar 4)");
    expect(text).toContain("Thu, Mar 4, 1:00 PM – 4:00 PM, MS-112");
    expect(text).toContain("https://evctutoring.com/admin/days-off");
  });

  it("says TODAY in the subject for a last-minute one", () => {
    expect(dayOffAlertMessage({ ...notice, today: "2027-03-04" }).subject).toContain("TODAY");
    const two = [notice.items[0], { ...notice.items[0], date: "2027-03-11" }];
    expect(dayOffAlertMessage({ ...notice, items: two, today: "2027-03-04" }).subject).toContain("TODAY");
  });

  it("counts several shifts, and words a cancellation differently", () => {
    const two = { ...notice, items: [notice.items[0], { ...notice.items[0], date: "2027-03-11" }] };
    expect(dayOffAlertMessage(two).subject).toBe("Day off: Sam Tutor (2 shifts from Thu, Mar 4)");
    expect(dayOffAlertMessage({ ...notice, cancelled: true }).subject).toMatch(/^Working after all/);
  });

  it("doesn't offer a reply to a tutor with no address", () => {
    expect(dayOffAlertMessage({ ...notice, email: null }).text).not.toContain("Reply to this email");
  });

  it("keeps a name with line breaks on one line, so it can't add email headers", () => {
    const { subject } = dayOffAlertMessage({ ...notice, name: "Sam\r\nBcc: x@example.com" });
    expect(subject).not.toMatch(/[\r\n]/);
  });

  it("gives the tutor the link to cancel", () => {
    expect(dayOffReceiptMessage(notice, "abc 1").text).toContain("/days-off?code=abc%201");
  });
});
