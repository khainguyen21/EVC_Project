# How to update the catalog (once a year)

EVC publishes a new catalog every year, usually for the fall term. The course reader only knows the courses in `src/utils/departments.ts`, so a new course gets the softer "check the course number" warning until that list is updated. Nothing breaks if it waits: the tutor still counts on the planner and is still published. There is no database change, so no migration.

1. **Get the list.** Copy every course from the catalog's Course Descriptions pages into a new file, `docs/evc-catalog-YYYY-YYYY.md`, in the same format as [the 2026-2027 file](evc-catalog-2026-2027.md): a heading per field, like `## Accounting (ACCTG)`, then one line per course, like `- ACCTG-001A (Principles of Financial Accounting)`. Note the total the catalog gives (613 courses in 63 fields in 2026-2027).
2. **Compare.** On a new `feature/catalog-update-YYYY` branch, run:
   `npx ts-node --project prisma/tsconfig.json scripts/compare-catalog.ts docs/evc-catalog-YYYY-YYYY.md`
   It only reads. It prints the course count (check it against the catalog's total), courses listed twice, new and gone departments, the courses to add and remove per department, and any planner problem.
3. **Update `src/utils/departments.ts`** as the report says. A new department gets a block with its code, its catalog name and its courses. II stays out (it is the tutoring course itself).
4. **Fix the planner if the report says so** (`src/utils/planner.ts`). `CALC` and `STATS` are the courses MS-112 must always have: if Math renumbers Calculus, put the new numbers there, or the planner never sees a Calculus tutor. A new department goes to LE-237 unless it is added to `DEPARTMENT_BUILDINGS`: ask William which room.
5. **Run the script again** until it says "Nothing to change". Then update the course count in `src/utils/departments.test.ts` (every course in the list, minus II's).
6. **Test:** `npm test`, then type a few new and removed courses in the form on the local app and check the warning.
7. **Open a pull request.**
