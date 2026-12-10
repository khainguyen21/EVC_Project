import { readFileSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";
import { compareCatalog, nothingToChange, parseCatalogList } from "./catalogCompare";
import type { Department } from "./departments";

const REFERENCE = readFileSync(join(__dirname, "../../docs/evc-catalog-2026-2027.md"), "utf8");

describe("parseCatalogList", () => {
  it("reads the list as Khai pasted it, bullets and headings", () => {
    const list = parseCatalogList(
      [
        "EVC course codes by field",
        "• Codes are written like COMSC-075. The catalog itself writes them with a space, like COMSC 075.",
        "• Three fields use two code prefixes: Communication Studies (COMM and COMS)",
        "Accounting (ACCTG)",
        "• ACCTG-001A (Principles of Financial Accounting)",
        "Communication Studies (COMM/COMS)",
        "• COMM-C1000 (Introduction to Public Speaking)",
      ].join("\n"),
    );
    expect(list).toEqual([
      { prefix: "ACCTG", number: "001A", name: "Principles of Financial Accounting", field: "Accounting" },
      { prefix: "COMM", number: "C1000", name: "Introduction to Public Speaking", field: "Communication Studies" },
    ]);
  });

  it("reads Markdown, a space for the dash, missing zeros and Windows line ends", () => {
    const list = parseCatalogList("## Math (MATH)\r\n\r\n- MATH 71 (Calculus I)\r\n* MATH-1A (Made Up)\r\n");
    expect(list.map((c) => [c.prefix, c.number, c.field])).toEqual([
      ["MATH", "071", "Math"],
      ["MATH", "001A", "Math"],
    ]);
  });

  it("keeps a course name's own brackets", () => {
    const [course] = parseCatalogList("• DLIT-110 (Adobe Acrobat and Google Apps Essentials DC (PDFs))");
    expect(course.name).toBe("Adobe Acrobat and Google Apps Essentials DC (PDFs)");
  });

  it("keeps four-digit numbers and C numbers as they are", () => {
    const list = parseCatalogList("• STAT-1000 (Statistics Support)\n• ECON-C2001 (Principles of Microeconomics)");
    expect(list.map((c) => c.number)).toEqual(["1000", "C2001"]);
  });

  it("skips lines that aren't courses", () => {
    expect(parseCatalogList("Dec 10, 2026 · @Khai\n\nMATH 71 is calculus\n• MATH-71\n")).toEqual([]);
  });

  it("reads every course of the 2026-2027 reference file", () => {
    const list = parseCatalogList(REFERENCE);
    expect(list).toHaveLength(613);
    expect(new Set(list.map((c) => c.field)).size).toBe(63);
  });
});

describe("compareCatalog", () => {
  const MATH: Department = { code: "MATH", name: "Mathematics", courses: "013 071 072" };
  const PSYCH: Department = { code: "PSYCH", name: "Psychology", also: ["PSYC"], courses: "C1000 012" };
  const course = (prefix: string, number: string, field = "") =>
    parseCatalogList(`${field ? `${field} (${prefix})\n` : ""}• ${prefix}-${number} (A course)`)[0];

  it("finds nothing to change between the reference file and the course reader", () => {
    const difference = compareCatalog(parseCatalogList(REFERENCE));
    expect(difference.changed).toEqual([]);
    expect(difference.newDepartments).toEqual([]);
    expect(difference.goneDepartments).toEqual([]);
    expect(difference.plannerProblems).toEqual([]);
    expect(difference.duplicates).toEqual([]);
    expect(nothingToChange(difference)).toBe(true);
  });

  it("names added and removed courses per department", () => {
    const list = [course("MATH", "013"), course("MATH", "071"), course("MATH", "079"), course("PSYCH", "012")];
    const { changed } = compareCatalog(list, [MATH, PSYCH]);
    expect(changed.map((c) => [c.department.code, c.added.map((a) => a.number), c.removed])).toEqual([
      ["MATH", ["079"], ["072"]],
      ["PSYCH", [], ["C1000"]],
    ]);
  });

  it("files a second prefix under its department", () => {
    const list = [course("MATH", "013"), course("MATH", "071"), course("MATH", "072"), course("PSYC", "C1000"), course("PSYCH", "012")];
    expect(compareCatalog(list, [MATH, PSYCH]).changed).toEqual([]);
  });

  it("names a new department with its field heading, and a gone one", () => {
    const list = [course("MATH", "013"), course("MATH", "071"), course("MATH", "072"), course("DATA", "010", "Data Science")];
    const { newDepartments, goneDepartments } = compareCatalog(list, [MATH, PSYCH]);
    expect(newDepartments.map((d) => [d.prefix, d.field, d.courses.length])).toEqual([["DATA", "Data Science", 1]]);
    expect(goneDepartments.map((d) => d.code)).toEqual(["PSYCH"]);
  });

  it("leaves II out, as the course reader does", () => {
    const list = [...parseCatalogList(REFERENCE), course("II", "300")];
    expect(compareCatalog(list).newDepartments).toEqual([]);
  });

  it("names a course listed twice, and counts it once", () => {
    const list = [course("MATH", "013"), course("MATH", "013"), course("MATH", "071"), course("MATH", "072")];
    const difference = compareCatalog(list, [MATH]);
    expect(difference.duplicates).toEqual(["MATH-013"]);
    expect(difference.courseCount).toBe(3);
    expect(difference.changed).toEqual([]);
  });

  it("warns when a course MS-112 must have leaves the catalog", () => {
    const list = parseCatalogList(REFERENCE).filter((c) => !(c.prefix === "MATH" && c.number === "071"));
    const difference = compareCatalog(list);
    expect(difference.plannerProblems).toEqual([expect.stringContaining("MATH-71")]);
    expect(nothingToChange(difference)).toBe(false);
  });

  it("warns when a department the planner names leaves the catalog", () => {
    const list = parseCatalogList(REFERENCE).filter((c) => c.prefix !== "BIOL" && c.prefix !== "STAT");
    const problems = compareCatalog(list).plannerProblems;
    expect(problems).toEqual(
      expect.arrayContaining([expect.stringContaining("STAT-C1000"), expect.stringContaining("BIOL"), expect.stringContaining("STAT is in")]),
    );
  });
});
