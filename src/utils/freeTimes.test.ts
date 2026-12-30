import { describe, expect, it } from "vitest";
import type { Day, Tutor } from "@/types";
import { hhmmToMinutes, type Weekday } from "./centerHours";
import { addDays, weekdayOf } from "./daysOff";
import {
  changeFreeTime,
  comingDate,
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

describe("days off", () => {
  // Monday, March 1, 2027 at 10:00 AM. The coming Thursday is March 4.
  const monday = { day: "Monday", date: "2027-03-01", minutes: 600 };
  const noonTo2 = free("Thursday", "12:00", "14:00");
  const off = (start: string, end: string, date = "2027-03-04") => ({
    date, start: hhmmToMinutes(start), end: hhmmToMinutes(end),
  });
  function thiMy(...daysOff: ReturnType<typeof off>[]): TutorMatch {
    const match = tutor("Thi My", ["Thursday", "12:00", "16:00"]);
    return { ...match, tutor: { ...match.tutor, daysOff } };
  }
  const visit = (...daysOff: ReturnType<typeof off>[]) =>
    matchFreeTime([thiMy(...daysOff)], noonTo2, monday).fits.map((fit) => formatRange(fit.shared));

  it("never sends a student to a tutor who is off the whole shift", () => {
    const result = matchFreeTime([thiMy(off("12:00", "16:00"))], noonTo2, monday);
    expect(result.fits).toEqual([]);
    expect(result.away.map((a) => [a.tutor.name, a.off.date])).toEqual([["Thi My", "2027-03-04"]]);
    expect(result.closest).toBeNull();
  });

  it("shortens the visit to the part the tutor is there", () => {
    expect(visit(off("13:00", "16:00"))).toEqual(["12:00 PM – 1:00 PM"]);
    expect(visit(off("12:00", "13:00"))).toEqual(["1:00 PM – 2:00 PM"]);
    // Off in the middle: the longer part wins.
    expect(visit(off("12:30", "13:00"))).toEqual(["1:00 PM – 2:00 PM"]);
    // Off only after the student leaves: nothing changes.
    expect(visit(off("15:00", "16:00"))).toEqual(["12:00 PM – 2:00 PM"]);
  });

  it("keeps a 30-minute visit, and counts a shorter one as away", () => {
    expect(visit(off("12:30", "16:00"))).toEqual(["12:00 PM – 12:30 PM"]);
    const result = matchFreeTime([thiMy(off("12:15", "16:00"))], noonTo2, monday);
    expect(result.fits).toEqual([]);
    expect(result.away).toHaveLength(1);
    expect(result.closest).toBeNull();
  });

  it("only looks at the coming date", () => {
    expect(visit(off("12:00", "16:00", "2027-03-11"))).toEqual(["12:00 PM – 2:00 PM"]);
    expect(visit()).toEqual(["12:00 PM – 2:00 PM"]);
    expect(matchFreeTime([thiMy(off("12:00", "16:00"))], noonTo2).fits).toHaveLength(1);
  });

  it("looks at next week once today's free time is over", () => {
    const thursday = (minutes: number) => ({ day: "Thursday", date: "2027-03-04", minutes });
    expect(comingDate(noonTo2, thursday(600))).toBe("2027-03-04");
    expect(comingDate(noonTo2, thursday(839))).toBe("2027-03-04");
    expect(comingDate(noonTo2, thursday(840))).toBe("2027-03-11");
    expect(comingDate(noonTo2, { day: "Friday", date: "2027-03-05", minutes: 0 })).toBe("2027-03-11");
    expect(comingDate(noonTo2, { day: "Thursday", date: "2026-12-31", minutes: 900 })).toBe("2027-01-07");
  });

  it("finds the right date from every day of the week, weekends included", () => {
    for (let i = 0; i < 7; i++) {
      const date = addDays("2027-02-26", i);
      const now = { day: weekdayOf(date), date, minutes: 600 };
      for (const day of ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"] as const) {
        const coming = comingDate(free(day, "12:00", "14:00"), now);
        expect(weekdayOf(coming)).toBe(day);
        expect(coming >= date && coming < addDays(date, 7)).toBe(true);
      }
    }
  });

  it("leaves out a tutor whose usual hours don't fit anyway", () => {
    const morning = matchFreeTime(
      [thiMy(off("12:00", "16:00"))], free("Thursday", "08:00", "10:00"), monday,
    );
    expect(morning).toMatchObject({ fits: [], away: [], closest: null });
  });

  it("points to the hours the tutor is really there as the closest", () => {
    const { closest, away } = matchFreeTime([thiMy(off("12:00", "14:00"))], noonTo2, monday);
    expect(away).toHaveLength(1);
    expect(closest && formatRange(closest.shift)).toBe("2:00 PM – 4:00 PM");
  });

  it("keeps the other people who can help, and counts only them", () => {
    const { fits, away } = matchFreeTime(
      [thiMy(off("12:00", "16:00")), tutor("Ana", ["Thursday", "13:00", "16:00"])],
      noonTo2,
      monday,
    );
    expect(away).toHaveLength(1);
    expect(describePeople(fits, "help")).toBe("1 person can help");
  });

  it("fuzz: a visit is never during a day off, and is always worth the walk", () => {
    const bad: unknown[] = [];
    let seed = 7;
    const pick = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    for (let i = 0; i < 5000; i++) {
      const range = () => {
        const start = 480 + pick(40) * 15;
        return { start, end: start + (1 + pick(16)) * 15 };
      };
      const shift = range();
      const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
      const match = tutor("Dee", ["Thursday", hhmm(shift.start), hhmm(shift.end)]);
      const daysOff = Array.from({ length: pick(3) }, () => ({ date: "2027-03-04", ...range() }));
      const wanted: FreeTime = { day: "Thursday", ...range() };
      const { fits, away } = matchFreeTime([{ ...match, tutor: { ...match.tutor, daysOff } }], wanted, monday);
      // One expect at the end: thousands of them make this slow.
      const good = fits.length + away.length <= 1 && fits.every(({ shared }) =>
        shared.end - shared.start >= 30 &&
        shared.start >= Math.max(shift.start, wanted.start) &&
        shared.end <= Math.min(shift.end, wanted.end) &&
        !daysOff.some((d) => d.start < shared.end && shared.start < d.end));
      if (!good) bad.push({ shift, daysOff, wanted, fits });
    }
    expect(bad).toEqual([]);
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

describe("matchFreeTime on a closed day", () => {
  const holidays = [{ date: "2027-02-15", name: "Presidents' Day" }];
  const thursday = { date: "2027-02-11", day: "Thursday", minutes: 600 };
  const matches = [tutor("Ann", ["Monday", "13:00", "16:00"])];

  it("offers nobody and names the holiday", () => {
    const result = matchFreeTime(matches, free("Monday", "12:00", "14:00"), thursday, holidays);
    expect(result).toMatchObject({
      fits: [],
      away: [],
      closest: null,
      holiday: { name: "Presidents' Day", date: "2027-02-15" },
    });
  });

  it("leaves other days alone", () => {
    const result = matchFreeTime(matches, free("Friday", "12:00", "14:00"), thursday, holidays);
    expect(result.holiday).toBeNull();
  });
});
