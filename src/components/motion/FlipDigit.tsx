import { useState } from "react";
import styles from "./flip.module.css";

/**
 * One card of a flip clock. When the digit changes, the top half of the old one
 * folds down and the bottom half of the new one lands on top of the old bottom.
 * A new card starts blank, so the clock flips into place when the page opens.
 */
export default function FlipDigit({ value }: { value: string }) {
  // \u00a0 is a space that still takes up a line, so a blank card keeps its size.
  const [shown, setShown] = useState({ value, previous: "\u00a0" });
  // LESSON: setting state while rendering is React's way to remember the last
  // value of a prop. React re-runs this component right away, before drawing.
  if (shown.value !== value) setShown({ value, previous: shown.value });

  const { previous } = shown;
  return (
    <span className={styles.card}>
      <span className={styles.top}>
        <span>{shown.value}</span>
      </span>
      <span className={styles.bottom}>
        <span>{previous}</span>
      </span>
      {/* A new key starts the animation again for each new digit. */}
      <span key={shown.value}>
        <span className={`${styles.top} ${styles.flapTop}`}>
          <span>{previous}</span>
        </span>
        <span className={`${styles.bottom} ${styles.flapBottom}`}>
          <span>{shown.value}</span>
        </span>
      </span>
    </span>
  );
}
