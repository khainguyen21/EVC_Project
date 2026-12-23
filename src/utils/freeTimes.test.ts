import { describe, expect, it } from "vitest";
import type { Day, Tutor } from "@/types";
import { hhmmToMinutes, type Weekday } from "./centerHours";
import {
  changeFreeTime,
  describePeople,
  firstFreeTime,
  formatRange,
  matchFreeTime,
  nextFreeTime,
  type FreeTime,
  type TutorMatch,
} from "./freeTimes";

function tutor(name: string, ...shifts: [Day, string, string][]): TutorMatch {
  const schedule: Tutor["schedule"] = shifts.map(([day, start, end]) => ({
    day, start, end, startTime: start, endTime: end, location: "MS-112",
  }));
  return { tutor: { name, subjects: [], schedule }, courses: ["Math 71"] };
}

function free(day: Weekday, start: string, end: string): FreeTime {
  return { day, start: hhmmToMinutes(start), end: hhmmToMinutes(end) };
}

const names = (result: ReturnType<typeof matchFreeTime>) =>
  result.fits.map((fit) => fit.tutor.name);

describe("matchFreeTime", () => {
  it("gives the shared time for a tutor who is there for part of it", () => {
    const result = matchFreeTime(
      [tutor("Dee", ["Monday", "14:00", "17:00"])],
      free("Monday", "13:00", "15:00"),
    );
    expect(result.fits).toHaveLength(1);
    expect(result.fits[0].shared).toEqual({ start: 840, end: 900 });
    expect(result.fits[0].courses).toEqual(["Math 71"]);
    expect(result.closest).toBeNull();
  });

  it("only looks at the day the student is free", () => {
    const result = matchFreeTime(
      [tutor("Dee", ["Tuesday", "13:00", "15:00"])],
      free("Monday", "13:00", "15:00"),
    );
    expect(result).toMatchObject({ fits: [], closest: null });
  });

  it("keeps a 30-minute visit and hides a shorter one", () => {
    const monday = free("Monday", "13:00", "15:00");
    expect(names(matchFreeTime([tutor("Ana", ["Monday", "14:30", "17:00"])], monday))).toEqual(["Ana"]);
    const short = matchFreeTime([tutor("Ben", ["Monday", "14:45", "17:00"])], monday);
    expect(names(short)).toEqual([]);
    expect(short.closest?.tutor.name).toBe("Ben");
  });

  it("lists the earliest first, then the longer visit", () => {
    const result = matchFreeTime(
      [
        tutor("Late", ["Monday", "14:00", "17:00"]),
        tutor("Short", ["Monday", "12:00", "14:00"]),
        tutor("Long", ["Monday", "12:00", "16:00"]),
      ],
      free("Monday", "13:00", "15:00"),
    );
    expect(names(result)).toEqual(["Long", "Short", "Late"]);
  });

  it("lists both of a tutor's shifts that day", () => {
    const result = matchFreeTime(
      [tutor("Dee", ["Monday", "09:00", "10:00"], ["Monday", "11:00", "12:00"])],
      free("Monday", "09:00", "12:00"),
    );
    expect(names(result)).toEqual(["Dee", "Dee"]);
  });

  it("finds the nearest shift, before or after, when nothing fits", () => {
    const result = matchFreeTime(
      [
        tutor("Morning", ["Monday", "09:00", "11:00"]),
        tutor("Evening", ["Monday", "16:00", "18:00"]),
      ],
      free("Monday", "13:00", "15:00"),
    );
    expect(result.fits).toEqual([]);
    expect(result.closest?.tutor.name).toBe("Evening");
  });

  it("skips a shift with missing or broken times", () => {
    const broken = tutor("Dee", ["Monday", "", "nope"]);
    delete broken.tutor.schedule[0].start;
    expect(matchFreeTime([broken], free("Monday", "09:00", "12:00"))).toMatchObject({
      fits: [],
      closest: null,
    });
  });
});

describe("describePeople", () => {
  it("counts a tutor with two shifts once", () => {
    const { fits } = matchFreeTime(
      [
        tutor("Dee", ["Monday", "09:00", "10:00"], ["Monday", "11:00", "12:00"]),
        tutor("Ana", ["Monday", "09:00", "12:00"]),
      ],
      free("Monday", "09:00", "12:00"),
    );
    const justDee = fits.filter((fit) => fit.tutor.name === "Dee");
    expect(describePeople(fits, "help")).toBe("2 people can help");
    expect(describePeople(justDee, "help")).toBe("1 person can help");
    expect(describePeople(fits, "here")).toBe("2 people are here");
    expect(describePeople(justDee, "here")).toBe("1 person is here");
    expect(describePeople(fits, "match")).toBe("2 people match");
    expect(describePeople(justDee, "match")).toBe("1 person matches");
  });
});

describe("the time pickers", () => {
  it("writes a range as clock times", () => {
    expect(formatRange({ start: 570, end: 780 })).toBe("9:30 AM – 1:00 PM");
  });

  it("moves the end when the start passes it, but never past 8:00 PM", () => {
    const monday = free("Monday", "13:00", "15:00");
    expect(changeFreeTime(monday, { start: 14 * 60 })).toEqual(free("Monday", "14:00", "15:00"));
    expect(changeFreeTime(monday, { start: 16 * 60 })).toEqual(free("Monday", "16:00", "17:00"));
    expect(changeFreeTime(monday, { start: 19.5 * 60 })).toEqual(free("Monday", "19:30", "20:00"));
  });

  it("starts on the given weekday, or Monday on a weekend", () => {
    expect(firstFreeTime("Wednesday").day).toBe("Wednesday");
    expect(firstFreeTime("Saturday").day).toBe("Monday");
    expect(firstFreeTime(undefined).day).toBe("Monday");
  });

  it("adds the next weekday at the same hours, and wraps Friday to Monday", () => {
    expect(nextFreeTime([free("Monday", "09:00", "11:00")])).toEqual(free("Tuesday", "09:00", "11:00"));
    expect(nextFreeTime([free("Friday", "09:00", "11:00")]).day).toBe("Monday");
    expect(nextFreeTime([]).day).toBe("Monday");
  });
});
