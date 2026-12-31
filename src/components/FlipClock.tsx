import { useSyncExternalStore } from "react";
import { getCampusNow } from "@/utils/availability";
import { clockFace } from "@/utils/clockFace";
import FlipDigit from "./motion/FlipDigit";
import styles from "./SchedulePage.module.css";

// LESSON: one string holds both numbers, read at the same moment, so the
// seconds can't roll over to 00 before the minute does. React only redraws
// when the string changes.
const readTime = () => `${getCampusNow().minutes} ${new Date().getSeconds()}`;

// The server has no clock to show; the cards start blank.
const noTime = () => null;

// Its own tick, so the rest of the schedule doesn't redraw every second.
function subscribe(onChange: () => void) {
  const interval = setInterval(onChange, 200);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    clearInterval(interval);
    document.removeEventListener("visibilitychange", onChange);
  };
}

// Counted from the right, so the ones digit keeps its card when 12 turns to 1.
const cards = (text: string) =>
  [...text].map((digit, i) => (
    <FlipDigit key={text.length - i} value={digit} />
  ));

const BLANK = "\u00a0\u00a0";

/** The campus time on flip cards. */
const FlipClock = () => {
  const time = useSyncExternalStore(subscribe, readTime, noTime);
  const [minutes, seconds] = (time ?? "0 0").split(" ").map(Number);
  const face = clockFace(minutes);

  return (
    <p>
      {/* Screen readers get the time as words, without the racing seconds. */}
      {time && (
        <span className={styles.srOnly}>
          {`${face.hour}:${face.minute} ${face.period}`}
        </span>
      )}
      <span className={styles.clockCards} aria-hidden="true">
        {cards(time ? face.hour : BLANK)}
        <span className={styles.clockColon}>:</span>
        {cards(time ? face.minute : BLANK)}
        <span className={styles.clockColon}>:</span>
        {cards(time ? String(seconds).padStart(2, "0") : BLANK)}
        <span className={styles.clockPeriod}>{face.period}</span>
      </span>
    </p>
  );
};

export default FlipClock;
