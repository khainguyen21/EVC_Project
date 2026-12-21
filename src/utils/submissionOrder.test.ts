import { describe, expect, test } from "vitest";
import { lastSentAt, sortSubmissions, toSubmissionSort } from "./submissionOrder";

/** A submission with only what the order reads. Made-up names only. */
function sent(id: number, name: string, createdAt: string, resubmittedAt: string | null = null) {
  return { id, name, createdAt, resubmittedAt };
}

// Ana sent first, Ben second, Cam third. Ana sent it again last of all.
const ana = sent(1, "Ana Lopez", "2026-12-01T17:00:00.000Z", "2026-12-06T20:00:00.000Z");
const ben = sent(2, "ben Tran", "2026-12-02T09:30:00.000Z");
const cam = sent(3, "Cam Ho", "2026-12-03T22:15:00.000Z");
const dee = sent(4, "Dee Wesley", "2026-12-05T08:00:00.000Z", "2026-12-05T09:00:00.000Z");
const all = [cam, dee, ben, ana];

const names = (list: { name: string }[]) => list.map((s) => s.name);

describe("sortSubmissions", () => {
  test("A–Z ignores capital letters", () => {
    expect(names(sortSubmissions(all, "name"))).toEqual(["Ana Lopez", "ben Tran", "Cam Ho", "Dee Wesley"]);
  });

  test("first sent goes by the first time, even if they sent it again later", () => {
    expect(names(sortSubmissions(all, "first"))).toEqual(["Ana Lopez", "ben Tran", "Cam Ho", "Dee Wesley"]);
  });

  test("newest counts sending it again", () => {
    expect(names(sortSubmissions(all, "newest"))).toEqual(["Ana Lopez", "Dee Wesley", "Cam Ho", "ben Tran"]);
  });

  test("the same time falls back to A to Z, then the row number", () => {
    const t = "2026-12-01T10:00:00.000Z";
    const list = [sent(9, "Zed", t), sent(7, "Abe", t), sent(3, "Abe", t)];
    expect(sortSubmissions(list, "first").map((s) => s.id)).toEqual([3, 7, 9]);
    expect(sortSubmissions(list, "newest").map((s) => s.id)).toEqual([3, 7, 9]);
  });

  test("times a second apart still sort", () => {
    const list = [sent(1, "B", "2026-12-01T10:00:01.000Z"), sent(2, "A", "2026-12-01T10:00:00.000Z")];
    expect(names(sortSubmissions(list, "first"))).toEqual(["A", "B"]);
    expect(names(sortSubmissions(list, "newest"))).toEqual(["B", "A"]);
  });

  test("a date that can't be read goes last in both date orders", () => {
    const broken = sent(5, "Aaron Broken", "not a date");
    const list = [broken, ben, cam];
    expect(names(sortSubmissions(list, "first"))).toEqual(["ben Tran", "Cam Ho", "Aaron Broken"]);
    expect(names(sortSubmissions(list, "newest"))).toEqual(["Cam Ho", "ben Tran", "Aaron Broken"]);
  });

  test("an unreadable first date still counts a good resubmission date for newest", () => {
    const odd = sent(6, "Odd", "", "2026-12-10T00:00:00.000Z");
    expect(names(sortSubmissions([ben, odd], "newest"))).toEqual(["Odd", "ben Tran"]);
    expect(names(sortSubmissions([ben, odd], "first"))).toEqual(["ben Tran", "Odd"]);
  });

  test("doesn't change the list it was given", () => {
    const before = names(all);
    sortSubmissions(all, "first");
    expect(names(all)).toEqual(before);
  });

  test("empty and one-row lists are fine", () => {
    expect(sortSubmissions([], "newest")).toEqual([]);
    expect(names(sortSubmissions([cam], "first"))).toEqual(["Cam Ho"]);
  });
});

describe("lastSentAt", () => {
  test("the later of the two dates", () => {
    expect(lastSentAt(ana)).toBe(Date.parse("2026-12-06T20:00:00.000Z"));
    expect(lastSentAt(ben)).toBe(Date.parse("2026-12-02T09:30:00.000Z"));
  });

  test("null when there is no readable date at all", () => {
    expect(lastSentAt(sent(1, "X", "nope"))).toBeNull();
  });
});

describe("toSubmissionSort", () => {
  test("a known sort comes back as itself", () => {
    expect(toSubmissionSort("first")).toBe("first");
    expect(toSubmissionSort("newest")).toBe("newest");
    expect(toSubmissionSort("name")).toBe("name");
  });

  test("anything else means A to Z", () => {
    for (const value of [null, undefined, "", "First", "oldest", 1, {}]) {
      expect(toSubmissionSort(value)).toBe("name");
    }
  });
});
