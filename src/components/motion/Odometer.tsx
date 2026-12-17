import { odometerSlots } from "@/utils/odometer";
import styles from "./motion.module.css";

const REEL = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

/**
 * Shows a number whose digits roll to their new value when it changes,
 * like a car's odometer. The first time it shows, nothing rolls.
 */
export default function Odometer({ value }: { value: string }) {
  return (
    <span className={styles.odometer}>
      {/* Screen readers get the plain number, not ten stacked digits. */}
      <span className={styles.srOnly}>{value}</span>
      {odometerSlots(value).map(({ key, char, digit }) =>
        digit === null ? (
          <span key={key} aria-hidden="true">
            {char}
          </span>
        ) : (
          <span key={key} className={styles.odoSlot} aria-hidden="true">
            <span className={styles.odoGhost}>{char}</span>
            {/* LESSON: a strip of 0–9. Showing 7 slides it up by 7 of its
                10 rows, which is 70% of its own height. */}
            <span className={styles.odoReel} style={{ translate: `0 ${-digit * 10}%` }}>
              {REEL.map((n) => (
                <span key={n}>{n}</span>
              ))}
            </span>
          </span>
        ),
      )}
    </span>
  );
}
