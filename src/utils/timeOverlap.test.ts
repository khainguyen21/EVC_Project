import { describe, expect, it } from "vitest";
import { sharedTime } from "./timeOverlap";

describe("sharedTime", () => {
  it("returns the shared part when the ranges partly overlap", () => {
    const tutor = { start: 600, end: 720 }; // 10:00-12:00
    const student = { start: 660, end: 780 }; // 11:00-1:00
    expect(sharedTime(tutor, student)).toEqual({ start: 660, end: 720 }); // 11:00-12:00
  });

  it("gives the same answer when the two ranges are swapped", () => {
    const tutor = { start: 600, end: 720 }; // 10:00-12:00
    const student = { start: 660, end: 780 }; // 11:00-1:00
    expect(sharedTime(student, tutor)).toEqual({ start: 660, end: 720 });
  });

  it("returns the smaller range when it sits inside the bigger one", () => {
    const tutor = { start: 540, end: 720 }; // 9:00-12:00
    const student = { start: 600, end: 660 }; // 10:00-11:00
    expect(sharedTime(tutor, student)).toEqual({ start: 600, end: 660 });
  });

  it("returns null when the ranges are apart, like 9-10 and 11-12", () => {
    const tutor = { start: 540, end: 600 }; // 9:00-10:00
    const student = { start: 660, end: 720 }; // 11:00-12:00
    expect(sharedTime(tutor, student)).toEqual(null);
  });

  it("returns null when one ends as the other starts, like 10-11 and 11-12", () => {
    const tutor = { start: 600, end: 660 }; // 10:00-11:00
    const student = { start: 660, end: 720 }; // 11:00-12:00
    expect(sharedTime(tutor, student)).toEqual(null);
  });
});
