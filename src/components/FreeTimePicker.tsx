"use client";

import { useEffect, useRef } from "react";
import { ArrowLeft, Plus, X } from "lucide-react";
import { WEEKDAYS, type Weekday } from "@/utils/centerHours";
import {
  MAX_FREE_TIMES,
  PICKER_END,
  PICKER_START,
  PICKER_STEP,
  formatMinutes,
  formatRange,
  type FreeTime,
} from "@/utils/freeTimes";
import styles from "./SchedulePage.module.css";

interface Props {
  freeTimes: FreeTime[];
  onAdd: () => void;
  onChange: (index: number, change: Partial<FreeTime>) => void;
  onRemove: (index: number) => void;
  onClose: () => void;
}

/** Every half hour from `from` to `to`, as dropdown options. */
const timeOptions = (from: number, to: number) => {
  const options = [];
  for (let minutes = from; minutes <= to; minutes += PICKER_STEP) {
    options.push(
      <option key={minutes} value={minutes}>
        {formatMinutes(minutes)}
      </option>,
    );
  }
  return options;
};

/** One row per time the student is free: the day, from and until. */
const FreeTimePicker = ({ freeTimes, onAdd, onChange, onRemove, onClose }: Props) => {
  const panelRef = useRef<HTMLDivElement>(null);

  // The button that opened this is gone, so pick up its focus.
  useEffect(() => panelRef.current?.focus({ preventScroll: true }), []);

  return (
    <div
      ref={panelRef}
      tabIndex={-1}
      className={styles.freePanel}
      role="group"
      aria-labelledby="free-times-title"
    >
      <div className={styles.freeHead}>
        <h2 id="free-times-title" className={styles.freeTitle}>
          When are you free?
        </h2>
        <button type="button" className={styles.freeButton} onClick={onClose}>
          <ArrowLeft size={18} aria-hidden="true" />
          {/* Phones show just "Back", so it fits beside the title. */}
          <span>
            Back<span className={styles.phoneHidden}> to full schedule</span>
          </span>
        </button>
      </div>
      {freeTimes.map((free, index) => (
        <div
          key={index}
          // On wide screens only the first row shows its labels, like a table.
          className={`${styles.freeRow} ${index > 0 ? styles.freeRowMore : ""}`}
        >
          <div className={styles.freeDay}>
            <label className={styles.freeLabel} htmlFor={`free-day-${index}`}>
              Day
            </label>
            <select
              id={`free-day-${index}`}
              className={styles.select}
              value={free.day}
              onChange={(e) => onChange(index, { day: e.target.value as Weekday })}
            >
              {WEEKDAYS.map((day) => (
                <option key={day} value={day}>
                  {day}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={styles.freeLabel} htmlFor={`free-from-${index}`}>
              Free from
            </label>
            <select
              id={`free-from-${index}`}
              className={styles.select}
              value={free.start}
              onChange={(e) => onChange(index, { start: Number(e.target.value) })}
            >
              {timeOptions(PICKER_START, PICKER_END - PICKER_STEP)}
            </select>
          </div>
          <div>
            <label className={styles.freeLabel} htmlFor={`free-until-${index}`}>
              Until
            </label>
            <select
              id={`free-until-${index}`}
              className={styles.select}
              value={free.end}
              onChange={(e) => onChange(index, { end: Number(e.target.value) })}
            >
              {timeOptions(free.start + PICKER_STEP, PICKER_END)}
            </select>
          </div>
          <button
            type="button"
            className={styles.freeRemove}
            onClick={() => {
              onRemove(index);
              // This button disappears, so keep focus nearby instead of dropping it.
              panelRef.current?.focus({ preventScroll: true });
            }}
            aria-label={`Remove ${free.day}, ${formatRange(free)}`}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      ))}
      {freeTimes.length < MAX_FREE_TIMES && (
        <button type="button" className={styles.freeButton} onClick={onAdd}>
          <Plus size={18} aria-hidden="true" />
          {freeTimes.length === 0 ? "Add a time you’re free" : "Add another time"}
        </button>
      )}
    </div>
  );
};

export default FreeTimePicker;
