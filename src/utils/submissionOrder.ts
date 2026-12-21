/**
 * The order of the list on Tutor Availability.
 *
 * - "name": A to Z, the old order.
 * - "first": who sent the form first. When two tutors want the same slot,
 *   William can see who asked first. Sending the form again later doesn't
 *   move a tutor back: they still asked when they first sent it.
 * - "newest": the latest news first, counting a tutor who sent it again, so
 *   William sees what came in since he last looked.
 */

export type SubmissionSort = "name" | "first" | "newest";

export const SUBMISSION_SORTS: { value: SubmissionSort; label: string }[] = [
  { value: "name", label: "A–Z" },
  { value: "first", label: "First sent" },
  { value: "newest", label: "Newest" },
];

/** What the order reads from a submission. Dates are ISO strings from the API. */
type Sortable = {
  id: number;
  name: string;
  createdAt: string;
  resubmittedAt: string | null;
};

/** A date as a number, or null if it is missing or can't be read. */
function time(iso: string | null): number | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  return Number.isNaN(t) ? null : t;
}

/** When the tutor last sent the form: their resubmission if any, else the first time. */
export function lastSentAt(s: Sortable): number | null {
  const first = time(s.createdAt);
  const again = time(s.resubmittedAt);
  if (first === null) return again;
  if (again === null) return first;
  return Math.max(first, again);
}

const byName = new Intl.Collator("en", { sensitivity: "base", numeric: true });

function compareNames(a: Sortable, b: Sortable): number {
  return byName.compare(a.name.trim(), b.name.trim()) || a.id - b.id;
}

/**
 * Earliest first (or latest first with `newestFirst`). A missing date always
 * goes last, so a broken row never sits at the top.
 */
function compareTimes(a: number | null, b: number | null, newestFirst: boolean): number {
  if (a === null || b === null) return (a === null ? 1 : 0) - (b === null ? 1 : 0);
  return newestFirst ? b - a : a - b;
}

/** The list in the chosen order. Returns a new list. */
export function sortSubmissions<T extends Sortable>(list: T[], sort: SubmissionSort): T[] {
  return [...list].sort((a, b) => {
    if (sort === "first") {
      return compareTimes(time(a.createdAt), time(b.createdAt), false) || compareNames(a, b);
    }
    if (sort === "newest") {
      return compareTimes(lastSentAt(a), lastSentAt(b), true) || compareNames(a, b);
    }
    return compareNames(a, b);
  });
}

/** A sort read back from storage, or A–Z if it isn't one. */
export function toSubmissionSort(value: unknown): SubmissionSort {
  return value === "first" || value === "newest" ? value : "name";
}
