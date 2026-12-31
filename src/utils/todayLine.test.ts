import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { todayLine } from "./todayLine";

// Pretend this computer is in Tokyo, so a time zone slip can't pass by luck.
const realZone = process.env.TZ;
beforeAll(() => {
  process.env.TZ = "Asia/Tokyo";
});
afterAll(() => {
  if (realZone === undefined) delete process.env.TZ;
  else process.env.TZ = realZone;
});

describe("todayLine", () => {
  it("writes the campus day and date in words", () => {
    expect(todayLine({ day: "Wednesday", date: "2026-12-30", minutes: 0 })).toBe(
      "Today is Wednesday, December\u00a030,\u00a02026",
    );
  });

  it("drops the zero in front of a small day", () => {
    expect(todayLine({ day: "Friday", date: "2027-01-01", minutes: 1439 })).toBe(
      "Today is Friday, January\u00a01,\u00a02027",
    );
  });
});
