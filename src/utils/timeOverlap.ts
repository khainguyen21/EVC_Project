/** A stretch of time in minutes after midnight, so 10:00 to 12:00 is { start: 600, end: 720 }. */
export interface TimeRange {
  start: number;
  end: number;
}

/**
 * The time two ranges share, or null when they share none.
 *
 * Example: a tutor is there 10-12 and a student is free 11-1, so they share 11-12.
 */
export function sharedTime(a: TimeRange, b: TimeRange): TimeRange | null {
  const start = Math.max(a.start, b.start);
  const end = Math.min(a.end, b.end);

  if (start < end) {
    return { start, end };
  }
  return null;
}
