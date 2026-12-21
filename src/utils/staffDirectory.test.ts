import { describe, expect, test } from "vitest";
import {
  countRoles,
  matchesSearch,
  roleOf,
  sortStaff,
  staffDirectory,
  toRoleFilter,
} from "./staffDirectory";

/** A staff member the way /api/tutors sends them. Made-up names only. */
function person(id: number, name: string, type: string | undefined, subjects: string[] = []) {
  return { id, name, type, subjects: subjects.map((s) => ({ name: s, field: "" })) };
}

const zoe = person(1, "Zoe Park", "tutor", ["Bio 71, 72"]);
const amy = person(2, "Amy Chen", "professor", ["Chem 1A"]);
const bob = person(3, "bob lee", "tutor", ["MATH 020-023"]);
const cal = person(4, "Cal Diaz", "staff", ["Open Computer Lab"]);
const ann = person(5, "Ann O’Brien", "tutor", ["English C1000", "ESL"]);
const max = person(6, "Max Ruiz", "professor", []);
const all = [zoe, amy, bob, cal, ann, max];

const names = (list: { name: string }[]) => list.map((p) => p.name);

describe("roleOf", () => {
  test("professor and staff keep their role", () => {
    expect(roleOf({ type: "professor" })).toBe("professor");
    expect(roleOf({ type: "staff" })).toBe("staff");
  });

  test("tutor, a missing role or an unknown one count as tutor, like the badge", () => {
    expect(roleOf({ type: "tutor" })).toBe("tutor");
    expect(roleOf({})).toBe("tutor");
    expect(roleOf({ type: "" })).toBe("tutor");
    expect(roleOf({ type: "Professor" })).toBe("tutor");
    expect(roleOf({ type: "admin" })).toBe("tutor");
  });
});

describe("sortStaff", () => {
  test("professors, then staff, then tutors, A to Z inside each", () => {
    expect(names(sortStaff(all))).toEqual([
      "Amy Chen",
      "Max Ruiz",
      "Cal Diaz",
      "Ann O’Brien",
      "bob lee",
      "Zoe Park",
    ]);
  });

  test("lowercase names sort with the rest, not after Z", () => {
    const list = sortStaff([person(1, "zed", "tutor"), person(2, "Abe", "tutor"), person(3, "bea", "tutor")]);
    expect(names(list)).toEqual(["Abe", "bea", "zed"]);
  });

  test("a stray space before a name doesn't send it to the top", () => {
    const list = sortStaff([person(1, "Bo Li", "tutor"), person(2, " Zia Ho", "tutor")]);
    expect(names(list)).toEqual(["Bo Li", " Zia Ho"]);
  });

  test("numbers in names sort as numbers", () => {
    const list = sortStaff([person(1, "Tutor 10", "tutor"), person(2, "Tutor 2", "tutor")]);
    expect(names(list)).toEqual(["Tutor 2", "Tutor 10"]);
  });

  test("two people with the same name keep a steady order by id", () => {
    const a = person(9, "Sam Vo", "tutor");
    const b = person(4, "Sam Vo", "tutor");
    expect(sortStaff([a, b]).map((p) => p.id)).toEqual([4, 9]);
    expect(sortStaff([b, a]).map((p) => p.id)).toEqual([4, 9]);
  });

  test("doesn't change the list it was given", () => {
    const before = names(all);
    sortStaff(all);
    expect(names(all)).toEqual(before);
  });

  test("an empty list stays empty", () => {
    expect(sortStaff([])).toEqual([]);
  });
});

describe("matchesSearch", () => {
  test("an empty or blank search matches everyone", () => {
    expect(matchesSearch(zoe, "")).toBe(true);
    expect(matchesSearch(zoe, "   ")).toBe(true);
  });

  test("matches part of a name, any case", () => {
    expect(matchesSearch(zoe, "zo")).toBe(true);
    expect(matchesSearch(zoe, "PARK")).toBe(true);
    expect(matchesSearch(zoe, "zoe  park")).toBe(true);
    expect(matchesSearch(zoe, "amy")).toBe(false);
  });

  test("matches a subject, so 'bio' finds Bio tutors", () => {
    expect(matchesSearch(zoe, "bio")).toBe(true);
    expect(matchesSearch(zoe, "bio 71")).toBe(true);
    expect(matchesSearch(bob, "math")).toBe(true);
    expect(matchesSearch(cal, "computer lab")).toBe(true);
    expect(matchesSearch(ann, "esl")).toBe(true);
    expect(matchesSearch(zoe, "chem")).toBe(false);
  });

  test("a curly apostrophe and a straight one match each other", () => {
    expect(matchesSearch(ann, "o'brien")).toBe(true);
    expect(matchesSearch(person(1, "Dee O'Neil", "tutor"), "o’neil")).toBe(true);
  });

  test("someone with no subjects can still be found by name", () => {
    expect(matchesSearch(max, "max")).toBe(true);
    expect(matchesSearch(max, "bio")).toBe(false);
    expect(matchesSearch({ name: "No Subjects" }, "no")).toBe(true);
  });

  test("characters that mean something in patterns are just text", () => {
    expect(matchesSearch(zoe, "(")).toBe(false);
    expect(matchesSearch(zoe, ".*")).toBe(false);
    expect(matchesSearch(bob, "020-023")).toBe(true);
  });
});

describe("countRoles", () => {
  test("counts each role and everyone", () => {
    expect(countRoles(all)).toEqual({ all: 6, professor: 2, staff: 1, tutor: 3 });
  });

  test("an empty list counts zero everywhere", () => {
    expect(countRoles([])).toEqual({ all: 0, professor: 0, staff: 0, tutor: 0 });
  });

  test("an unknown role is counted as a tutor, so the groups add up", () => {
    const counts = countRoles([person(1, "A", "admin"), person(2, "B", undefined)]);
    expect(counts).toEqual({ all: 2, professor: 0, staff: 0, tutor: 2 });
  });
});

describe("staffDirectory", () => {
  test("'all' with no search is the whole list, in order", () => {
    expect(names(staffDirectory(all, "all", ""))).toEqual(names(sortStaff(all)));
  });

  test("a role shows only that group, A to Z", () => {
    expect(names(staffDirectory(all, "professor", ""))).toEqual(["Amy Chen", "Max Ruiz"]);
    expect(names(staffDirectory(all, "staff", ""))).toEqual(["Cal Diaz"]);
    expect(names(staffDirectory(all, "tutor", ""))).toEqual(["Ann O’Brien", "bob lee", "Zoe Park"]);
  });

  test("role and search work together", () => {
    expect(names(staffDirectory(all, "tutor", "bio"))).toEqual(["Zoe Park"]);
    expect(names(staffDirectory(all, "professor", "bio"))).toEqual([]);
    expect(names(staffDirectory(all, "all", "chem"))).toEqual(["Amy Chen"]);
  });

  test("every role group put together is the whole list, with nobody twice", () => {
    const groups = ["professor", "staff", "tutor"].flatMap((r) =>
      staffDirectory(all, toRoleFilter(r), "").map((p) => p.id),
    );
    expect(groups).toEqual(sortStaff(all).map((p) => p.id));
  });
});

describe("toRoleFilter", () => {
  test("a known role comes back as itself", () => {
    expect(toRoleFilter("professor")).toBe("professor");
    expect(toRoleFilter("staff")).toBe("staff");
    expect(toRoleFilter("tutor")).toBe("tutor");
    expect(toRoleFilter("all")).toBe("all");
  });

  test("anything else means everyone", () => {
    for (const value of [null, undefined, "", "Tutor", "admin", 3, {}, "tutor "]) {
      expect(toRoleFilter(value)).toBe("all");
    }
  });
});
