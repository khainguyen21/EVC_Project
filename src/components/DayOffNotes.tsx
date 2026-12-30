"use client";

import { useState } from "react";
import type { ScheduleEntry } from "@/types";
import type { CampusNow } from "@/utils/availability";
import { isSoon, missedPart, shortDay, type DayOff } from "@/utils/daysOff";
import styles from "./SchedulePage.module.css";

interface Props {
  slot: ScheduleEntry;
  /** This shift's days off still to come, soonest first (see shiftDaysOff). */
  daysOff: DayOff[];
  now: CampusNow;
}

/**
 * The next day a tutor misses this shift, in amber when it's this week. Any
 * others wait behind a button, so the row stays short.
 */
const DayOffNotes = ({ slot, daysOff, now }: Props) => {
  const [open, setOpen] = useState(false);
  if (daysOff.length === 0) return null;
  const more = daysOff.length - 1;
  return (
    <>
      {(open ? daysOff : daysOff.slice(0, 1)).map((off) => (
        <span
          key={`${off.date}-${off.start}`}
          className={[styles.offNote, !isSoon(off, now) && styles.offNoteLater]
            .filter(Boolean)
            .join(" ")}
        >
          Off {shortDay(off.date)},{" "}
          {/* Kept whole, so a narrow phone never leaves "PM" on its own line. */}
          <span className={styles.offPart}>{missedPart(slot, off)}</span>
        </span>
      ))}
      {more > 0 && (
        <button
          type="button"
          className={styles.offMore}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? "Show less" : `+${more} more ${more === 1 ? "day" : "days"} off`}
        </button>
      )}
    </>
  );
};

export default DayOffNotes;
