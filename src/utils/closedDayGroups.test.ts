import { describe, expect, it } from "vitest";
import { formatDateRange, groupClosedDays } from "./closedDayGroups";

let nextId = 1;
const day = (name: string, date: string) => ({ id: nextId++, name, date });
const summary = (days: { name: string; date: string }[]) =>
  groupClosedDays(days).map((g) => `${g.name} ${g.start}..${g.end} (${g.days.length})`);

describe("groupClosedDays", () => {
  it("joins a week of Spring Break into one", () => {
    expect(
      summary([
        day("Spring Break", "2027-03-22"),
        day("Spring Break", "2027-03-23"),
        day("Spring Break", "2027-03-24"),
        day("Spring Break", "2027-03-25"),
        day("Spring Break", "2027-03-26"),
      ]),
    ).toEqual(["Spring Break 2027-03-22..2027-03-26 (5)"]);
  });

  it("keeps a run together across a weekend (Presidents' Friday + Monday)", () => {
    expect(
      summary([day("Presidents' Day", "2027-02-12"), day("Presidents' Day", "2027-02-15")]),
    ).toEqual(["Presidents' Day 2027-02-12..2027-02-15 (2)"]);
  });

  it("joins winter break across the weekend and the new year", () => {
    const winter = ["2026-12-24", "2026-12-25", "2026-12-28", "2026-12-29", "2026-12-30",
      "2026-12-31", "2027-01-01"].map((d) => day("Winter break", d));
    expect(summary(winter)).toEqual(["Winter break 2026-12-24..2027-01-01 (7)"]);
  });

  it("splits when a school day sits between two days with the same name", () => {
    expect(
      summary([day("Spring Break", "2027-03-22"), day("Spring Break", "2027-03-24")]),
    ).toEqual([
      "Spring Break 2027-03-22..2027-03-22 (1)",
      "Spring Break 2027-03-24..2027-03-24 (1)",
    ]);
  });

  it("splits back-to-back days with different names", () => {
    expect(
      summary([day("Thanksgiving", "2026-11-26"), day("Day after Thanksgiving", "2026-11-27")]),
    ).toHaveLength(2);
  });

  it("ignores case and spaces in names", () => {
    expect(
      summary([day("Spring break ", "2027-03-22"), day("spring Break", "2027-03-23")]),
    ).toEqual(["Spring break  2027-03-22..2027-03-23 (2)"]);
  });

  it("sorts days first, whatever order they come in", () => {
    expect(
      summary([
        day("Spring Break", "2027-03-24"),
        day("Labor Day", "2026-09-07"),
        day("Spring Break", "2027-03-22"),
        day("Spring Break", "2027-03-23"),
      ]),
    ).toEqual([
      "Labor Day 2026-09-07..2026-09-07 (1)",
      "Spring Break 2027-03-22..2027-03-24 (3)",
    ]);
  });

  it("keeps a Saturday someone added inside the run", () => {
    expect(
      summary([
        day("Break", "2027-03-26"),
        day("Break", "2027-03-27"),
        day("Break", "2027-03-29"),
      ]),
    ).toEqual(["Break 2027-03-26..2027-03-29 (3)"]);
  });

  it("keeps every original day, ids included", () => {
    const input = [day("A", "2027-03-22"), day("A", "2027-03-23"), day("B", "2027-03-24")];
    const groups = groupClosedDays(input);
    expect(groups.flatMap((g) => g.days)).toEqual(input);
  });

  it("returns nothing for no days", () => {
    expect(groupClosedDays([])).toEqual([]);
  });
});

describe("formatDateRange", () => {
  it("shows one date when start and end match", () => {
    expect(formatDateRange("2026-09-07", "2026-09-07")).toBe("September 7th, 2026");
  });

  it("shortens a range inside one month", () => {
    expect(formatDateRange("2027-03-22", "2027-03-26")).toBe("March 22nd – 26th, 2027");
  });

  it("names both months inside one year", () => {
    expect(formatDateRange("2026-11-30", "2026-12-04")).toBe(
      "November 30th – December 4th, 2026",
    );
  });

  it("names both years across New Year's", () => {
    expect(formatDateRange("2026-12-24", "2027-01-01")).toBe(
      "December 24th, 2026 – January 1st, 2027",
    );
  });
});
