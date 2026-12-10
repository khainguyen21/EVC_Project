/**
 * Compares a new EVC catalog list with the course reader's list
 * (departments.ts), for the yearly catalog update. See "How to update the
 * catalog" in docs/ROADMAP.md, and scripts/compare-catalog.ts, which prints
 * the result.
 *
 * The list is the one Khai pasted in December 2026
 * (docs/evc-catalog-2026-2027.md): a heading line per field, like
 * "Accounting (ACCTG)", then a line per course, like
 * "• ACCTG-001A (Principles of Financial Accounting)". Bullets, Markdown
 * headings and a space in place of the dash ("ACCTG 001A") all read.
 */
import { DEPARTMENTS, type Department } from "./departments";
import { CALC, DEPARTMENT_BUILDINGS, STATS, WANTED } from "./planner";

/** One course line of the new list. */
export interface CatalogCourse {
  /** As the list writes it: "PSYC" for PSYC-C1000, though it files under PSYCH. */
  prefix: string;
  /** As the catalog writes it: "075", "001A", "C1000". */
  number: string;
  name: string;
  /** The field heading it came under: "Psychology". Empty if none came before. */
  field: string;
}

/** Departments the course reader leaves out on purpose. II-210 is tutoring itself. */
const LEFT_OUT = new Set(["II"]);

// "• ACCTG-001A (Principles of Financial Accounting)". The name runs to the
// last ")", since some names hold their own: "(Adobe Acrobat ... (PDFs))".
const COURSE_LINE = /^[\s•*-]*([A-Z]{1,6})[-\s](C?\d{1,4}[A-Z]?)\s*\((.*)\)\s*$/;

// "Accounting (ACCTG)", "## Communication Studies (COMM/COMS)".
const FIELD_LINE = /^[\s#•*-]*(.+?)\s*\(([A-Z]{1,6}(?:\/[A-Z]{1,6})*)\)\s*$/;

/** "75" -> "075", "1A" -> "001A", as the catalog writes them. "C1000" and "1000" stay. */
function padNumber(number: string): string {
  return number.replace(/^\d+/, (digits) => digits.padStart(3, "0"));
}

/** "075" -> "75", "001A" -> "1A", the planner's way. "C1000" stays. */
function plannerNumber(number: string): string {
  return number.replace(/^\d+/, (digits) => String(parseInt(digits, 10)));
}

/** Every course line in the list, in order. Other lines are skipped. */
export function parseCatalogList(text: string): CatalogCourse[] {
  const courses: CatalogCourse[] = [];
  let field = "";
  for (const line of text.split(/\r?\n/)) {
    const course = COURSE_LINE.exec(line);
    if (course) {
      courses.push({
        prefix: course[1],
        number: padNumber(course[2]),
        name: course[3].trim(),
        field,
      });
      continue;
    }
    const heading = FIELD_LINE.exec(line);
    if (heading) field = heading[1].trim();
  }
  return courses;
}

export interface CatalogDifference {
  /** Courses read from the list, II's included. */
  courseCount: number;
  /** Fields in the list, II's included. */
  fieldCount: number;
  /** Courses the list has twice, as "ACCTG-001A". Usually a copying slip. */
  duplicates: string[];
  /** A department the reader doesn't know yet, with its courses. */
  newDepartments: { prefix: string; field: string; courses: CatalogCourse[] }[];
  /** A department of the reader's that the list doesn't have at all. */
  goneDepartments: Department[];
  /** Per known department, the courses to add and the numbers to take out. */
  changed: { department: Department; added: CatalogCourse[]; removed: string[] }[];
  /** What the planner's own lists name that the new list no longer has. */
  plannerProblems: string[];
}

/** Which of the reader's departments a prefix files under: "PSYC" -> PSYCH. */
function departmentOf(prefix: string, departments: Department[]): Department | undefined {
  return departments.find((d) => d.code === prefix || d.also?.includes(prefix));
}

/** What would change if the reader followed the new list. */
export function compareCatalog(
  list: CatalogCourse[],
  departments: Department[] = DEPARTMENTS,
): CatalogDifference {
  const seen = new Set<string>();
  const duplicates: string[] = [];
  const byDepartment = new Map<string, CatalogCourse[]>();
  const unknown = new Map<string, CatalogCourse[]>();
  const fields = new Set<string>();

  for (const course of list) {
    const key = `${course.prefix}-${course.number}`;
    if (seen.has(key)) {
      duplicates.push(key);
      continue;
    }
    seen.add(key);
    fields.add(course.field || course.prefix);
    if (LEFT_OUT.has(course.prefix)) continue;

    const department = departmentOf(course.prefix, departments);
    const bucket = department ? byDepartment : unknown;
    const id = department?.code ?? course.prefix;
    bucket.set(id, [...(bucket.get(id) ?? []), course]);
  }

  const changed: CatalogDifference["changed"] = [];
  const goneDepartments: Department[] = [];
  for (const department of departments) {
    const listed = byDepartment.get(department.code);
    if (!listed) {
      goneDepartments.push(department);
      continue;
    }
    const current = department.courses.split(/\s+/).filter(Boolean);
    const added = listed.filter((c) => !current.includes(c.number));
    const removed = current.filter((n) => !listed.some((c) => c.number === n));
    if (added.length || removed.length) changed.push({ department, added, removed });
  }

  const newDepartments = [...unknown].map(([prefix, courses]) => ({
    prefix,
    field: courses[0].field,
    courses,
  }));

  // The planner's lists, read the planner's way ("MATH-71"), against the new list.
  const listedForPlanner = new Set(
    [...byDepartment].flatMap(([code, courses]) =>
      courses.map((c) => `${code}-${plannerNumber(c.number)}`),
    ),
  );
  const plannerProblems = [
    ...[...CALC, ...STATS]
      .filter((code) => !listedForPlanner.has(code))
      .map((code) => `${code} is a course MS-112 must have (CALC or STATS), but the list doesn't have it.`),
    ...[...WANTED.map((w) => w.department), ...Object.keys(DEPARTMENT_BUILDINGS)]
      .filter((code) => !byDepartment.has(code))
      .map((code) => `${code} is in WANTED or DEPARTMENT_BUILDINGS, but the list doesn't have it.`),
  ];

  return {
    courseCount: seen.size,
    fieldCount: fields.size,
    duplicates,
    newDepartments,
    goneDepartments,
    changed,
    plannerProblems,
  };
}

/** True when the reader already matches the list and the planner is fine. */
export function nothingToChange(difference: CatalogDifference): boolean {
  return (
    difference.newDepartments.length === 0 &&
    difference.goneDepartments.length === 0 &&
    difference.changed.length === 0 &&
    difference.plannerProblems.length === 0
  );
}
