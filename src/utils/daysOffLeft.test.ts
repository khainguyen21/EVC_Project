import { describe, expect, it } from "vitest";
import { daysOffLeft } from "./daysOffLeft";
import type { DayOff } from "./isOffNow";

// Two Thursdays, both off 1:00 PM to 4:00 PM.
const jan14: DayOff = { date: "2027-01-14", start: 780, end: 960 };
const jan21: DayOff = { date: "2027-01-21", start: 780, end: 960 };
const at = (date: string, minutes: number) => ({ day: "", date, minutes });

describe("daysOffLeft", () => {
  it("is empty with no days off", () => {
    expect(daysOffLeft([], at("2027-01-14", 800))).toEqual([]);
  });

  it("keeps days off that are still to come, in the same order", () => {
    expect(daysOffLeft([jan14, jan21], at("2027-01-11", 600))).toEqual([jan14, jan21]);
  });

  it("drops a day off from an earlier date, even when it's earlier in the day now", () => {
    expect(daysOffLeft([jan14, jan21], at("2027-01-15", 600))).toEqual([jan21]);
  });

  it("keeps today's until its last minute, then drops it", () => {
    expect(daysOffLeft([jan14], at("2027-01-14", 600))).toEqual([jan14]);
    expect(daysOffLeft([jan14], at("2027-01-14", 959))).toEqual([jan14]);
    expect(daysOffLeft([jan14], at("2027-01-14", 960))).toEqual([]);
  });

  it("keeps a later date, even when it's later in the day now", () => {
    expect(daysOffLeft([jan21], at("2027-01-14", 1200))).toEqual([jan21]);
  });

  it("works across the new year", () => {
    const dec31: DayOff = { ...jan14, date: "2026-12-31" };
    expect(daysOffLeft([dec31, jan14], at("2027-01-01", 0))).toEqual([jan14]);
  });
});
