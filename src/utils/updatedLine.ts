/**
 * The "Updated February 20, 2027" line on the printed schedule, so two copies
 * on a wall can be told apart. The date is when the public schedule last
 * changed, as a campus (California) date.
 *
 * `iso` arrives like "2027-02-21T02:30:00.000Z". The Z means UTC, which is 7
 * or 8 hours ahead of California. A missing or broken date gives null, and
 * the sheet leaves the line out.
 */
export function updatedLine(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const changed = new Date(iso);
  // A broken date doesn't throw: its time is NaN ("not a number").
  if (Number.isNaN(changed.getTime())) return null;

  const date = changed.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "America/Los_Angeles",
  });
  return `Updated ${date}`;
}
