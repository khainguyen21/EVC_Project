import { describe, expect, it } from "vitest";
import { easter, evcClosedDays, ruleClosedDays } from "./evcClosedDays";

const dates = (days: { date: string }[]) => days.map((d) => d.date);
const find = (days: { name: string; date: string }[], name: string) =>
  days.filter((d) => d.name === name).map((d) => d.date);
const weekdayOf = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();

// The district's published holiday schedules (San José-Evergreen CCD, HR
// "Holiday Schedule"), every row. All of them fall on weekdays.
const DISTRICT_SCHEDULES: Record<number, string[]> = {
  2024: [
    "2024-07-04", "2024-09-02", "2024-11-11", "2024-11-28", "2024-11-29",
    "2024-12-24", "2024-12-25", "2024-12-26", "2024-12-27", "2024-12-30",
    "2024-12-31", "2025-01-01", "2025-01-20", "2025-02-14", "2025-02-17",
    "2025-04-17", "2025-04-18", "2025-05-26", "2025-06-19",
  ],
  2025: [
    "2025-07-04", "2025-09-01", "2025-11-10", "2025-11-27", "2025-11-28",
    "2025-12-24", "2025-12-25", "2025-12-26", "2025-12-29", "2025-12-30",
    "2025-12-31", "2026-01-01", "2026-01-19", "2026-02-13", "2026-02-16",
    "2026-04-02", "2026-04-03", "2026-05-25", "2026-06-19",
  ],
  2026: [
    "2026-07-03", "2026-09-07", "2026-11-09", "2026-11-26", "2026-11-27",
    "2026-12-24", "2026-12-25", "2026-12-28", "2026-12-29", "2026-12-30",
    "2026-12-31", "2027-01-01", "2027-01-18", "2027-02-12", "2027-02-15",
    "2027-03-25", "2027-03-26", "2027-05-31", "2027-06-18",
  ],
};

describe("the rules match the district's holiday schedules", () => {
  for (const [fallYear, expected] of Object.entries(DISTRICT_SCHEDULES)) {
    it(`reproduces ${fallYear}–${Number(fallYear) + 1} exactly`, () => {
      const year = Number(fallYear);
      expect(dates(ruleClosedDays(year))).toEqual(expected);
      expect(dates(evcClosedDays(`${year}-07-01`, `${year + 1}-06-30`))).toEqual(expected);
    });
  }
});

describe("evcClosedDays for real terms", () => {
  it("gives Fall 2026 its four closures, with Veterans Day on the Monday", () => {
    expect(evcClosedDays("2026-08-24", "2026-12-10")).toEqual([
      { name: "Labor Day", date: "2026-09-07" },
      { name: "Veterans Day", date: "2026-11-09" },
      { name: "Thanksgiving break", date: "2026-11-26" },
      { name: "Thanksgiving break", date: "2026-11-27" },
    ]);
  });

  it("gives Winter 2027 only MLK Day", () => {
    expect(evcClosedDays("2027-01-04", "2027-01-21")).toEqual([
      { name: "Martin Luther King Jr. Day", date: "2027-01-18" },
    ]);
  });

  it("gives Spring 2027 Presidents' Day and Mar 25–26, but not Spring Break", () => {
    expect(evcClosedDays("2027-01-25", "2027-05-21")).toEqual([
      { name: "Presidents' Day", date: "2027-02-12" },
      { name: "Presidents' Day", date: "2027-02-15" },
      { name: "Native American & Cesar Chavez Day", date: "2027-03-25" },
      { name: "Native American & Cesar Chavez Day", date: "2027-03-26" },
    ]);
  });

  it("leaves out Memorial Day, which is after spring classes end", () => {
    expect(find(evcClosedDays("2027-01-25", "2027-05-21"), "Memorial Day")).toEqual([]);
    expect(find(evcClosedDays("2027-01-25", "2027-05-31"), "Memorial Day")).toEqual([
      "2027-05-31",
    ]);
  });

  it("gives a summer term Juneteenth and the Fourth of July", () => {
    expect(evcClosedDays("2027-06-14", "2027-07-30")).toEqual([
      { name: "Juneteenth", date: "2027-06-18" },
      { name: "Independence Day", date: "2027-07-05" },
    ]);
  });

  it("names every winter break day the same, so it shows as one", () => {
    const days = evcClosedDays("2026-12-14", "2027-01-23");
    expect(find(days, "Winter break")).toHaveLength(7);
    expect(find(days, "Martin Luther King Jr. Day")).toEqual(["2027-01-18"]);
    expect(days).toHaveLength(8);
  });
});

describe("the rules in later years", () => {
  it("works out Fall 2027 (Thursday Nov 11 stays on the day)", () => {
    expect(evcClosedDays("2027-08-23", "2027-12-10")).toEqual([
      { name: "Labor Day", date: "2027-09-06" },
      { name: "Veterans Day", date: "2027-11-11" },
      { name: "Thanksgiving break", date: "2027-11-25" },
      { name: "Thanksgiving break", date: "2027-11-26" },
    ]);
  });

  it("works out Spring 2028: MLK, Presidents' Day, the days before Easter, Memorial Day", () => {
    // Easter 2028 is April 16.
    expect(evcClosedDays("2028-01-10", "2028-06-02")).toEqual([
      { name: "Martin Luther King Jr. Day", date: "2028-01-17" },
      { name: "Presidents' Day", date: "2028-02-18" },
      { name: "Presidents' Day", date: "2028-02-21" },
      { name: "Native American & Cesar Chavez Day", date: "2028-04-13" },
      { name: "Native American & Cesar Chavez Day", date: "2028-04-14" },
      { name: "Memorial Day", date: "2028-05-29" },
    ]);
  });

  it("moves Veterans Day like the district does", () => {
    const vet = (fallYear: number) => find(ruleClosedDays(fallYear), "Veterans Day");
    expect(vet(2030)).toEqual(["2030-11-11"]); // Monday: stays
    expect(vet(2031)).toEqual(["2031-11-10"]); // Tuesday: back to Monday
    expect(vet(2037)).toEqual(["2037-11-09"]); // Wednesday: back to Monday
    expect(vet(2027)).toEqual(["2027-11-11"]); // Thursday: stays
    expect(vet(2033)).toEqual(["2033-11-11"]); // Friday: stays
    expect(vet(2028)).toEqual(["2028-11-10"]); // Saturday: Friday
    expect(vet(2029)).toEqual(["2029-11-12"]); // Sunday: Monday
  });

  it("ends winter break on the Monday when New Year's Day is a Sunday (2034)", () => {
    // Christmas is a Sunday too, so the Friday before it makes seven.
    expect(find(ruleClosedDays(2033), "Winter break")).toEqual([
      "2033-12-23", "2033-12-26", "2033-12-27", "2033-12-28", "2033-12-29",
      "2033-12-30", "2034-01-02",
    ]);
  });

  it("ends winter break on Friday Dec 31 when New Year's Day is a Saturday (2028)", () => {
    const winter = find(ruleClosedDays(2027), "Winter break");
    expect(winter).toHaveLength(7);
    expect(winter.at(-1)).toEqual("2027-12-31");
    expect(winter).toContain("2027-12-24");
  });

  it("works out Thanksgiving when November starts on a Thursday (2029)", () => {
    expect(find(ruleClosedDays(2029), "Thanksgiving break")).toEqual([
      "2029-11-22",
      "2029-11-23",
    ]);
  });
});

describe("easter", () => {
  it("knows Easter Sunday for years we can check", () => {
    expect(
      [2024, 2025, 2026, 2027, 2028, 2038, 2049].map((y) =>
        easter(y).toISOString().slice(0, 10),
      ),
    ).toEqual([
      "2024-03-31",
      "2025-04-20",
      "2026-04-05",
      "2027-03-28",
      "2028-04-16",
      "2038-04-25",
      "2049-04-18",
    ]);
  });
});

describe("evcClosedDays edge cases", () => {
  it("returns nothing for reversed dates", () => {
    expect(evcClosedDays("2027-05-21", "2027-01-25")).toEqual([]);
  });

  it("includes a closed day on the first and last day of the term", () => {
    expect(dates(evcClosedDays("2027-01-18", "2027-01-18"))).toEqual(["2027-01-18"]);
  });

  it("returns nothing for a term with no closed days", () => {
    expect(evcClosedDays("2027-04-05", "2027-05-07")).toEqual([]);
  });

  it("never lists a weekend or the same date twice, across many years", () => {
    const all = evcClosedDays("2020-01-01", "2060-12-31");
    const seen = new Set<string>();
    for (const { date } of all) {
      expect(weekdayOf(date), date).not.toBe(0);
      expect(weekdayOf(date), date).not.toBe(6);
      expect(seen.has(date), date).toBe(false);
      seen.add(date);
    }
    expect(dates(all)).toEqual([...dates(all)].sort());
  });

  it("gives every year 19 weekdays, each on the right weekday", () => {
    for (let year = 2020; year <= 2060; year++) {
      const days = ruleClosedDays(year);
      expect(days, `${year}`).toHaveLength(19);
      expect(days.every((d) => ![0, 6].includes(weekdayOf(d.date))), `${year}`).toBe(true);
      const on = (name: string) => find(days, name).map(weekdayOf);
      expect(on("Labor Day"), `${year}`).toEqual([1]);
      expect(on("Thanksgiving break"), `${year}`).toEqual([4, 5]);
      expect(on("Martin Luther King Jr. Day"), `${year}`).toEqual([1]);
      expect(on("Presidents' Day"), `${year}`).toEqual([5, 1]);
      expect(on("Native American & Cesar Chavez Day"), `${year}`).toEqual([4, 5]);
      expect(on("Memorial Day"), `${year}`).toEqual([1]);
      expect(find(days, "Winter break"), `${year}`).toHaveLength(7);
      // Every day stays inside its school year.
      expect(days.every((d) => d.date >= `${year}-07-01` && d.date <= `${year + 1}-06-30`)).toBe(
        true,
      );
    }
  });
});
