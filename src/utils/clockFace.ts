/** What the flip clock's cards show, e.g. "4", "12", "PM". */
export interface ClockFace {
  hour: string;
  minute: string;
  period: "AM" | "PM";
}

/**
 * Turns minutes since midnight (972) into a 12-hour clock face (4:12 PM).
 * The number is always a whole number from 0 to 1439.
 */
export function clockFace(minutes: number): ClockFace {
  const hour24 = Math.floor(minutes / 60);
  return {
    // % 12 gives 0 at midnight and at noon, where a clock says 12. 0 counts as
    // false, so || swaps in the 12.
    hour: String(hour24 % 12 || 12),
    minute: String(minutes % 60).padStart(2, "0"),
    period: hour24 < 12 ? "AM" : "PM",
  };
}
