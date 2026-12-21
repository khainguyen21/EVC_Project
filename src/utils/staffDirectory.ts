/**
 * The list on Admin → Manage Staff: who shows, in what order.
 *
 * Professors come first, then staff, then tutors, each group A to Z, so
 * William finds the few professors and staff without scrolling past every
 * tutor, and finds a tutor by name. The role buttons above the list show one
 * group, and the search box narrows by name or subject.
 */

export type StaffRole = "professor" | "staff" | "tutor";
export type RoleFilter = "all" | StaffRole;

export const STAFF_ROLES: StaffRole[] = ["professor", "staff", "tutor"];

/** What the directory reads from a staff member. */
type Listable = {
  id?: number;
  name: string;
  type?: string;
  subjects?: { name: string }[];
};

/**
 * A staff member's role. Anything that isn't "professor" or "staff" counts as
 * a tutor, the same way the Role badge shows it.
 */
export function roleOf(person: { type?: string }): StaffRole {
  return person.type === "professor" || person.type === "staff"
    ? person.type
    : "tutor";
}

const byName = new Intl.Collator("en", { sensitivity: "base", numeric: true });

/** Professors, then staff, then tutors; A to Z inside each. Returns a new list. */
export function sortStaff<T extends Listable>(people: T[]): T[] {
  return [...people].sort(
    (a, b) =>
      STAFF_ROLES.indexOf(roleOf(a)) - STAFF_ROLES.indexOf(roleOf(b)) ||
      byName.compare(a.name.trim(), b.name.trim()) ||
      (a.id ?? 0) - (b.id ?? 0),
  );
}

/** Lowercase, straight apostrophes, single spaces: "O’Brien  Lee" -> "o'brien lee". */
function tidy(text: string): string {
  return text.replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim().toLowerCase();
}

/** Does the search box text appear in their name or one of their subjects? */
export function matchesSearch(person: Listable, search: string): boolean {
  const needle = tidy(search);
  if (!needle) return true;
  return (
    tidy(person.name).includes(needle) ||
    (person.subjects ?? []).some((s) => tidy(s.name).includes(needle))
  );
}

/** How many people have each role, plus everyone, for the role buttons. */
export function countRoles(people: Listable[]): Record<RoleFilter, number> {
  const counts = { all: people.length, professor: 0, staff: 0, tutor: 0 };
  for (const person of people) counts[roleOf(person)]++;
  return counts;
}

/** The rows to show: the chosen role and search, in directory order. */
export function staffDirectory<T extends Listable>(
  people: T[],
  role: RoleFilter,
  search: string,
): T[] {
  return sortStaff(people).filter(
    (person) =>
      (role === "all" || roleOf(person) === role) &&
      matchesSearch(person, search),
  );
}

/** A role filter read back from storage, or "all" if it isn't one. */
export function toRoleFilter(value: unknown): RoleFilter {
  return value === "professor" || value === "staff" || value === "tutor"
    ? value
    : "all";
}
