/**
 * Shows what changes when the course reader follows a new EVC catalog list.
 * It only reads: it changes no file and touches no database.
 *
 *   npx ts-node --project prisma/tsconfig.json scripts/compare-catalog.ts docs/evc-catalog-2027-2028.md
 *
 * The list goes in the same format as docs/evc-catalog-2026-2027.md. Steps are
 * in "How to update the catalog" in docs/ROADMAP.md.
 */
import { readFileSync } from "fs";
import { compareCatalog, nothingToChange, parseCatalogList } from "../src/utils/catalogCompare";

const path = process.argv[2];
if (!path) {
  console.error("Give the new list's file, e.g. docs/evc-catalog-2027-2028.md");
  process.exit(1);
}

const list = parseCatalogList(readFileSync(path, "utf8"));
if (list.length === 0) {
  console.error(`No course lines in ${path}. They look like "• ACCTG-001A (Principles of Financial Accounting)".`);
  process.exit(1);
}

const difference = compareCatalog(list);
const named = (courses: { number: string; name: string }[]) =>
  courses.map((c) => `${c.number} (${c.name})`).join(", ");

console.log(`The list has ${difference.courseCount} courses in ${difference.fieldCount} fields.`);
console.log("Check that matches what the catalog says before going on.\n");

if (difference.duplicates.length) {
  console.log(`Listed twice (check the list): ${difference.duplicates.join(", ")}\n`);
}

if (nothingToChange(difference)) {
  console.log("Nothing to change: the course reader already matches this list.");
  process.exit(0);
}

if (difference.newDepartments.length) {
  console.log("NEW DEPARTMENTS (add a block to src/utils/departments.ts):");
  for (const { prefix, field, courses } of difference.newDepartments) {
    console.log(`  ${prefix}  ${field || "(no field heading)"}: ${named(courses)}`);
  }
  console.log("  Each goes to LE-237 on the planner unless added to DEPARTMENT_BUILDINGS. Ask William.\n");
}

if (difference.goneDepartments.length) {
  console.log("DEPARTMENTS NO LONGER IN THE CATALOG (remove from src/utils/departments.ts):");
  for (const d of difference.goneDepartments) console.log(`  ${d.code}  ${d.name}`);
  console.log("");
}

if (difference.changed.length) {
  console.log("COURSE CHANGES (in src/utils/departments.ts):");
  for (const { department, added, removed } of difference.changed) {
    console.log(`  ${department.code}`);
    if (added.length) console.log(`    add:    ${named(added)}`);
    if (removed.length) console.log(`    remove: ${removed.join(" ")}`);
  }
  console.log("");
}

if (difference.plannerProblems.length) {
  console.log("PLANNER (src/utils/planner.ts), fix these too:");
  for (const problem of difference.plannerProblems) console.log(`  ${problem}`);
  console.log("");
}
