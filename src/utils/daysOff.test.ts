import { describe, expect, it } from "vitest";
import type { ScheduleEntry, Term } from "@/types";
import {
  addDays,
  checkRequest,
  dayOffRequestSchema,
  helpEnds,
  isSoon,
  missedPart,
  shiftDaysOff,
  shortDay,
  timesInside,
  upcomingShifts,
  weekdayOf,
} from "./daysOff";
import { FALL_2026_HOURS } from "./testFixtures";

const term: Term = {
  id: 1,
  name: "Spring 2027",
  startDate: "2027-01-25",
  endDate: "2027-05-21",
  isActive: true,
  holidays: [{ id: 1, name: "Washington's Birthday", date: "2027-02-15" }],
  buildingHours: FALL_2026_HOURS,
};
const slot = (day: string, start: string, end: string): ScheduleEntry => ({
  day: day as ScheduleEntry["day"],
  start,
  end,
  startTime: "",
  endTime: "4:00 PM",
  location: "MS-112",
});
const thursday = slot("Thursday", "13:00", "16:00");
const at = (date: string, minutes = 0) => ({ day: weekdayOf(date), date, minutes });

describe("dates", () => {
  it("adds days across months, years and both clock changes", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-03-13", 1)).toBe("2027-03-14");
    expect(addDays("2027-03-14", 1)).toBe("2027-03-15");
    expect(addDays("2027-11-07", 1)).toBe("2027-11-08");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  });

  it("names the day without a timezone moving it", () => {
    expect(weekdayOf("2027-01-14")).toBe("Thursday");
    expect(shortDay("2027-01-14")).toBe("Thu, Jan 14");
  });
});

describe("upcomingShifts", () => {
  it("gives one shift per week, soonest first, for eight weeks", () => {
    const shifts = upcomingShifts([thursday], term, at("2027-03-01"));
    expect(shifts).toHaveLength(8);
    expect(shifts[0]).toEqual({ date: "2027-03-04", start: 780, end: 960, location: "MS-112" });
    expect(shifts[7].date).toBe("2027-04-22");
  });

  it("keeps today's shift until it ends", () => {
    expect(upcomingShifts([thursday], term, at("2027-03-04", 959))[0].date).toBe("2027-03-04");
    expect(upcomingShifts([thursday], term, at("2027-03-04", 960))[0].date).toBe("2027-03-11");
  });

  it("skips closed days and dates outside the term", () => {
    const monday = slot("Monday", "09:00", "12:00");
    expect(upcomingShifts([monday], term, at("2027-02-10"))[0].date).toBe("2027-02-22");
    expect(upcomingShifts([monday], term, at("2027-01-01"))[0].date).toBe("2027-01-25");
    expect(upcomingShifts([monday], term, at("2027-05-18"))).toEqual([]);
  });

  it("counts a shift typed twice once, and skips one with unreadable times", () => {
    const shifts = upcomingShifts(
      [thursday, thursday, slot("Thursday", "noon", "16:00"), slot("Thursday", "16:00", "13:00")],
      term,
      at("2027-05-18"),
    );
    expect(shifts).toHaveLength(1);
  });
});

describe("checkRequest", () => {
  const shifts = upcomingShifts([thursday], term, at("2027-03-01"));
  const ask = (change = {}) => ({ date: "2027-03-04", shiftStart: 780, start: 780, end: 960, ...change });

  it("accepts a whole shift, or part of one", () => {
    expect(checkRequest([ask()], shifts, [])).toEqual([
      { date: "2027-03-04", shiftStart: 780, start: 780, end: 960, location: "MS-112" },
    ]);
    expect(checkRequest([ask({ end: 840 })], shifts, [])).toMatchObject([{ start: 780, end: 840 }]);
  });

  it("refuses a shift that isn't theirs, times outside it, and one already sent", () => {
    expect(checkRequest([ask({ date: "2027-03-05" })], shifts, [])).toMatch(/shifts have changed/);
    expect(checkRequest([ask({ shiftStart: 540 })], shifts, [])).toMatch(/shifts have changed/);
    expect(checkRequest([ask({ start: 700 })], shifts, [])).toMatch(/inside your shift/);
    expect(checkRequest([ask({ end: 961 })], shifts, [])).toMatch(/inside your shift/);
    expect(checkRequest([ask({ start: 900, end: 900 })], shifts, [])).toMatch(/before the end/);
    expect(checkRequest([ask(), ask()], shifts, [])).toMatch(/already/);
    expect(checkRequest([ask()], shifts, [{ date: "2027-03-04", shiftStart: 780 }])).toMatch(/already/);
  });

  it("fuzz: whatever is sent, only time inside a real shift gets through", () => {
    let seed = 7;
    const random = (max: number) => {
      seed = (seed * 48271) % 2147483647;
      return seed % max;
    };
    let accepted = 0;
    for (let i = 0; i < 5000; i++) {
      const requests = Array.from({ length: 1 + random(3) }, () => ({
        date: addDays("2027-03-01", random(12)),
        shiftStart: random(4) ? 780 : random(1500),
        start: 700 + random(300),
        end: 700 + random(300),
      }));
      const result = checkRequest(requests, shifts, []);
      if (typeof result === "string") continue;
      accepted++;
      for (const item of result) {
        expect(weekdayOf(item.date)).toBe("Thursday");
        expect(item.start).toBeGreaterThanOrEqual(780);
        expect(item.end).toBeLessThanOrEqual(960);
        expect(item.start).toBeLessThan(item.end);
      }
    }
    expect(accepted).toBeGreaterThan(20);
  });

  it("refuses broken input before it gets that far", () => {
    const ok = (value: unknown) => dayOffRequestSchema.safeParse(value).success;
    expect(ok([ask()])).toBe(true);
    for (const bad of [
      [], null, "x", [null], [ask({ start: "780" })], [ask({ start: 1.5 })], [ask({ start: NaN })],
      [ask({ end: 9999 })], [ask({ date: "tomorrow" })], Array(500).fill(ask()),
    ]) {
      expect(ok(bad)).toBe(false);
    }
  });
});

describe("what students see", () => {
  const off = { date: "2027-03-04", start: 780, end: 960 };

  const monday = at("2027-03-01", 600);

  it("puts a day off on the right shift only", () => {
    expect(shiftDaysOff(thursday, [off], monday)).toEqual([off]);
    expect(shiftDaysOff(slot("Tuesday", "13:00", "16:00"), [off], monday)).toEqual([]);
    expect(shiftDaysOff(slot("Thursday", "09:00", "12:00"), [off], monday)).toEqual([]);
    expect(shiftDaysOff(slot("Thursday", "16:00", "18:00"), [off], monday)).toEqual([]);
    expect(shiftDaysOff(slot("Thursday", "noon", "16:00"), [off], monday)).toEqual([]);
    expect(shiftDaysOff(thursday, undefined, monday)).toEqual([]);
  });

  it("lists several Thursdays soonest first, however far ahead", () => {
    const dates = ["2027-04-22", "2027-03-04", "2027-03-11"];
    const many = dates.map((date) => ({ ...off, date }));
    expect(shiftDaysOff(thursday, many, monday).map((d) => d.date)).toEqual([
      "2027-03-04",
      "2027-03-11",
      "2027-04-22",
    ]);
  });

  it("calls a day off soon for seven days, today included", () => {
    expect(isSoon(off, at("2027-02-25"))).toBe(false);
    expect(isSoon(off, at("2027-02-26"))).toBe(true);
    expect(isSoon(off, at("2027-03-04"))).toBe(true);
  });

  it("says whole shift, or which part", () => {
    expect(missedPart(thursday, off)).toBe("whole shift");
    expect(missedPart(thursday, { ...off, end: 840 })).toBe("1:00 PM – 2:00 PM");
    expect(missedPart(thursday, { ...off, start: 900 })).toBe("3:00 PM – 4:00 PM");
  });

  it("ends help early when the tutor leaves early", () => {
    const early = [{ ...off, start: 900 }];
    expect(helpEnds(thursday, early, at("2027-03-04", 800))).toBe("3:00 PM");
    expect(helpEnds(thursday, early, at("2027-03-11", 800))).toBe("4:00 PM");
    expect(helpEnds(thursday, [], at("2027-03-04", 800))).toBe("4:00 PM");
  });
});

describe("timesInside", () => {
  it("offers both ends and the quarter hours between", () => {
    expect(timesInside({ start: 780, end: 825 })).toEqual([780, 795, 810, 825]);
    expect(timesInside({ start: 550, end: 582 })).toEqual([550, 555, 570, 582]);
  });
});
