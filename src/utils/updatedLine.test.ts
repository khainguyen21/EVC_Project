import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { updatedLine } from "./updatedLine";

// Pretend this computer is in Tokyo. On a computer in California, code that
// forgets the time zone gives the right answer by luck.
const realZone = process.env.TZ;
beforeAll(() => {
  process.env.TZ = "Asia/Tokyo";
});
afterAll(() => {
  if (realZone === undefined) delete process.env.TZ;
  else process.env.TZ = realZone;
});

describe("updatedLine", () => {
  it("writes the date in words", () => {
    // Noon in California.
    expect(updatedLine("2027-02-20T20:00:00.000Z")).toBe("Updated February 20, 2027");
  });

  it("keeps the California date for a change made in the evening", () => {
    // 6:30 pm on February 20 in California is already February 21 in UTC.
    expect(updatedLine("2027-02-21T02:30:00.000Z")).toBe("Updated February 20, 2027");
  });

  it("is right on both sides of midnight in summer time", () => {
    expect(updatedLine("2027-07-01T06:59:00.000Z")).toBe("Updated June 30, 2027");
    expect(updatedLine("2027-07-01T07:00:00.000Z")).toBe("Updated July 1, 2027");
  });

  it("keeps the old year on New Year's Eve", () => {
    expect(updatedLine("2027-01-01T05:00:00.000Z")).toBe("Updated December 31, 2026");
  });

  it("gives null when there is no date", () => {
    expect(updatedLine(null)).toBeNull();
    expect(updatedLine(undefined)).toBeNull();
    expect(updatedLine("")).toBeNull();
  });

  it("gives null for a broken date instead of printing 'Invalid Date'", () => {
    expect(updatedLine("not a date")).toBeNull();
    expect(updatedLine("2027-13-45T00:00:00.000Z")).toBeNull();
  });
});
