import type { CampusNow } from "@/utils/availability";
import { todayLine } from "@/utils/todayLine";
import FlipClock from "./FlipClock";
import styles from "./SchedulePage.module.css";

/** Today's date on the green sign, with the campus time on flip cards. */
const WelcomeLine = ({ now }: { now?: CampusNow }) => {
  return (
    <div className={`${styles.today} ${now ? "" : styles.todayWaiting}`}>
      {/* Empty until then. CSS holds its space, so no made-up date is sent. */}
      <p>{now && todayLine(now)}</p>
      <FlipClock />
    </div>
  );
};

export default WelcomeLine;
