import type { CampusNow } from "@/utils/availability";
import { todayLine } from "@/utils/todayLine";
import FlipClock from "./FlipClock";
import styles from "./SchedulePage.module.css";

// Holds the space until the browser knows the time, so the sign doesn't jump.
const PLACEHOLDER: CampusNow = {
  day: "Wednesday",
  date: "2026-09-30",
  minutes: 0,
};

/** Today's date on the green sign, with the campus time on flip cards. */
const WelcomeLine = ({ now }: { now?: CampusNow }) => {
  const shown = now ?? PLACEHOLDER;

  return (
    <div className={`${styles.today} ${now ? "" : styles.todayWaiting}`}>
      <p>{todayLine(shown)}</p>
      <FlipClock />
    </div>
  );
};

export default WelcomeLine;
