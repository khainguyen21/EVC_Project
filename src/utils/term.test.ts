import { describe, expect, it } from "vitest";
import type { AdminTerm } from "@/types";
import { FALL_2026_HOURS } from "./testFixtures";
import { getCampusStatus, outsideTermNote, pickDefaultTerm } from "./term";

function term(id: number, extra: Partial<AdminTerm> = {}): AdminTerm {
  return {
    id,
    name: `Term ${id}`,
    startDate: "2026-08-31",
    endDate: "2026-12-12",
    isActive: false,
    holidays: [],
    buildingHours: FALL_2026_HOURS,
    availabilityCode: null,
    submissionCount: 0,
    ...extra,
  };
}

describe("outsideTermNote", () => {
  const fall = term(1, {
    name: "Fall 2026",
    holidays: [{ id: 1, name: "Labor Day", date: "2026-09-07" }],
  });
  const noteOn = (date: string) =>
    outsideTermNote(getCampusStatus({ day: "Monday", minutes: 600, date }, fall), fall);

  it("says when the hours begin before the term, and that they ended after it", () => {
    expect(noteOn("2026-08-30")).toEqual({
      title: "Fall 2026 tutoring hasn’t started yet.",
      text: "These hours begin August 31st, 2026.",
    });
    expect(noteOn("2026-12-13")?.title).toBe("Fall 2026 tutoring has ended.");
  });

  it("says nothing during the term, its first and last day and holidays included", () => {
    for (const date of ["2026-08-31", "2026-09-07", "2026-10-15", "2026-12-12"]) {
      expect(noteOn(date)).toBeNull();
    }
  });

  it("says nothing with no term, or before the campus clock is known", () => {
    expect(outsideTermNote({ open: true }, null)).toBeNull();
    expect(outsideTermNote(undefined, fall)).toBeNull();
  });
});

describe("pickDefaultTerm", () => {
  const today = "2026-11-27";
  const fall = term(1, { isActive: true, startDate: "2026-08-31", endDate: "2026-12-12" });
  const winter = term(2, { startDate: "2026-12-14", endDate: "2027-01-23" });
  const oldSpring = term(3, { startDate: "2026-01-26", endDate: "2026-05-22" });

  it("opens a term William just added, ahead of the running active term", () => {
    expect(pickDefaultTerm([winter, fall, oldSpring], today)?.id).toBe(2);
  });

  it("opens the term with the form open first", () => {
    const fallForm = { ...fall, availabilityCode: "fall-form" };
    expect(pickDefaultTerm([winter, fallForm, oldSpring], today)?.id).toBe(1);
  });

  it("with no newer term, stays on the active one", () => {
    expect(pickDefaultTerm([fall, oldSpring], today)?.id).toBe(1);
  });

  it("once every term has ended: the active one, else the newest", () => {
    expect(pickDefaultTerm([winter, fall, oldSpring], "2027-06-01")?.id).toBe(1);
    expect(pickDefaultTerm([winter, oldSpring], "2027-06-01")?.id).toBe(2);
    expect(pickDefaultTerm([], today)).toBeUndefined();
  });

  it("opens the term William last picked, ahead of the rest", () => {
    expect(pickDefaultTerm([winter, fall, oldSpring], today, 1)?.id).toBe(1);
    expect(pickDefaultTerm([winter, fall, oldSpring], today, 3)?.id).toBe(3);
  });

  it("ignores a picked term that was deleted since", () => {
    expect(pickDefaultTerm([winter, fall], today, 99)?.id).toBe(2);
    expect(pickDefaultTerm([winter, fall], today, null)?.id).toBe(2);
  });
});
