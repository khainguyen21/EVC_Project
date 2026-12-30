import { describe, expect, it } from "vitest";
import { isOffNow, type DayOff } from "./isOffNow";

// Thursday, January 14, off 1:00 PM to 4:00 PM.
const maria: DayOff = { date: "2027-01-14", start: 780, end: 960 };
const at = (date: string, minutes: number) => ({ day: "Thursday", date, minutes });

describe("isOffNow", () => {
  it("is false with no days off", () => {
    expect(isOffNow([], at("2027-01-14", 800))).toBe(false);
  });

  it("is true during the time off", () => {
    expect(isOffNow([maria], at("2027-01-14", 800))).toBe(true);
  });

  it("counts the first minute but not the last, like a shift does", () => {
    expect(isOffNow([maria], at("2027-01-14", 779))).toBe(false);
    expect(isOffNow([maria], at("2027-01-14", 780))).toBe(true);
    expect(isOffNow([maria], at("2027-01-14", 959))).toBe(true);
    expect(isOffNow([maria], at("2027-01-14", 960))).toBe(false);
  });

  it("is false at the same time on another Thursday", () => {
    expect(isOffNow([maria], at("2027-01-21", 800))).toBe(false);
  });

  it("checks every day off, not only the first", () => {
    const later: DayOff = { date: "2027-01-21", start: 540, end: 600 };
    expect(isOffNow([maria, later], at("2027-01-21", 550))).toBe(true);
  });
});
