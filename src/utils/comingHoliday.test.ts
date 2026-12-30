import { describe, expect, it } from "vitest";
import { comingHoliday, type FreeTime } from "./freeTimes";

const holidays = [{ date: "2027-02-15", name: "Presidents' Day" }];
const monday: FreeTime = { day: "Monday", start: 12 * 60, end: 14 * 60 };

describe("comingHoliday", () => {
  it("names the holiday when the coming Monday is closed", () => {
    // Thursday, February 11
    const now = { date: "2027-02-11", day: "Thursday", minutes: 600 };
    expect(comingHoliday(monday, now, holidays)).toBe("Presidents' Day");
  });

  it("is null when the coming Monday is a normal day", () => {
    const now = { date: "2027-02-18", day: "Thursday", minutes: 600 };
    expect(comingHoliday(monday, now, holidays)).toBeNull();
  });

  it("means today while the free time isn't over", () => {
    const now = { date: "2027-02-15", day: "Monday", minutes: 600 };
    expect(comingHoliday(monday, now, holidays)).toBe("Presidents' Day");
  });

  it("means next week once today's free time is over", () => {
    const now = { date: "2027-02-15", day: "Monday", minutes: 15 * 60 };
    expect(comingHoliday(monday, now, holidays)).toBeNull();
  });
});
