import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

// proxy.ts only guards the /admin pages, so every API route has to check the
// sign-in itself. This fails when a new one forgets to. A route belongs on
// this list only if it's safe for anyone on the internet to call.
const PUBLIC = [
  "POST availability", // the tutor form; the code in the link is the gate
  // The day-off form; the code in the link and a student ID are the gate.
  "POST days-off",
  "POST days-off/cancel",
  "POST days-off/lookup",
  "GET settings",
  "GET term",
  "GET tutors",
];

const API_DIR = join(process.cwd(), "src", "app", "api");
const HANDLER = /export\s+(?:async\s+function|const)\s+(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\b/g;
const CHECK =
  /const (\w+) = await (?:requireAdmin\(\);?\s*if \(\1\) return \1|getSession\(\);?\s*if \(!\1\) \{?\s*return NextResponse\.json\([^;]*?status: 401)/;

/** Each handler in a route file, and whether it turns away anyone not signed in before using the database. */
function handlers(source: string): { method: string; guarded: boolean }[] {
  const found = [...source.matchAll(HANDLER)];
  return found.map((match, i) => {
    const body = source.slice(match.index, found[i + 1]?.index);
    const check = body.search(CHECK);
    const firstQuery = body.search(/prisma\./);
    return { method: match[1], guarded: check !== -1 && (firstQuery === -1 || check < firstQuery) };
  });
}

const routes = readdirSync(API_DIR, { recursive: true, encoding: "utf8" })
  .filter((file) => file.endsWith("route.ts"))
  .flatMap((file) =>
    handlers(readFileSync(join(API_DIR, file), "utf8")).map(({ method, guarded }) => ({
      name: `${method} ${relative(API_DIR, join(API_DIR, file, "..")).replaceAll("\\", "/")}`,
      guarded,
    })),
  );

describe("who can call each API route", () => {
  it("finds the routes", () => expect(routes.length).toBeGreaterThan(20));

  it("needs a sign-in for everything not on the public list", () => {
    expect(routes.filter((r) => !r.guarded).map((r) => r.name).sort()).toEqual([...PUBLIC].sort());
  });

  it("notices a missing check, a check after the query, and one that is ignored", () => {
    const guarded = (body: string) => handlers(`export async function GET() { ${body} }`)[0].guarded;
    const check = "const unauthorized = await requireAdmin(); if (unauthorized) return unauthorized;";
    expect(guarded(`${check} await prisma.tutor.findMany();`)).toBe(true);
    expect(guarded("await prisma.tutor.findMany();")).toBe(false);
    expect(guarded(`await prisma.tutor.findMany(); ${check}`)).toBe(false);
    expect(guarded("await requireAdmin(); await prisma.tutor.findMany();")).toBe(false);
  });
});
