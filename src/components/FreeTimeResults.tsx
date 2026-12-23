import type { CSSProperties } from "react";
import {
  describePeople,
  formatMinutes,
  formatRange,
  type Fit,
  type FreeTimeResult,
} from "@/utils/freeTimes";
import type { TimeRange } from "@/utils/timeOverlap";
import LocationBadge from "./LocationBadge";
import { TutorName } from "./TutorCard";
import styles from "./SchedulePage.module.css";

interface Props {
  results: FreeTimeResult[];
  /** What the student searched or picked, or "" for any course. */
  courseLabel: string;
}

const HOUR = 60;

/** Where a range sits on a bar that covers `whole`. */
const place = (range: TimeRange, whole: TimeRange): CSSProperties => {
  const length = whole.end - whole.start;
  return {
    left: `${((range.start - whole.start) / length) * 100}%`,
    width: `${((range.end - range.start) / length) * 100}%`,
  };
};

/** The whole hours that hold the free time and every shift, so the bars line up. */
const barRange = (free: TimeRange, fits: Fit[]): TimeRange => ({
  start: Math.floor(Math.min(free.start, ...fits.map((f) => f.shift.start)) / HOUR) * HOUR,
  end: Math.ceil(Math.max(free.end, ...fits.map((f) => f.shift.end)) / HOUR) * HOUR,
});

/**
 * The hours written above the bars: every hour on a short bar, every second or
 * third on a longer one. Never more than five, so they fit on a phone.
 */
const hourLabels = ({ start, end }: TimeRange): number[] => {
  const hours = (end - start) / HOUR;
  const step = hours <= 4 ? 1 : hours <= 8 ? 2 : Math.ceil(hours / 4);
  const labels: number[] = [];
  for (let time = start; time <= end; time += step * HOUR) labels.push(time);
  return labels;
};

/** Centers a label on its hour line, but keeps the two end ones inside the bar. */
const placeLabel = (time: number, whole: TimeRange): CSSProperties => {
  const percent = ((time - whole.start) / (whole.end - whole.start)) * 100;
  const shift = percent === 0 ? 0 : percent === 100 ? -100 : -50;
  return { left: `${percent}%`, transform: `translateX(${shift}%)` };
};

/**
 * The "When I'm free" list: one sign per free time, then the tutoring that
 * fits it. The bars only repeat the times written beside them, so screen
 * readers skip them.
 */
const FreeTimeResults = ({ results, courseLabel }: Props) => {
  if (results.length === 0) {
    return (
      <p className={styles.freeNone}>Add a time you’re free to see what fits.</p>
    );
  }

  // The instruction is the same for every day, so only the first list gets it.
  const firstList = results.findIndex(({ fits }) => fits.length > 0);

  return results.map(({ free, fits, closest }, index) => {
    const whole = barRange(free, fits);
    const hourWidth = {
      "--hour": `${(HOUR / (whole.end - whole.start)) * 100}%`,
    } as CSSProperties;

    return (
      <section key={index} className={styles.subject}>
        <div className={styles.subjectHead}>
          <h2 className={styles.subjectTitle}>{free.day}</h2>
        </div>

        {fits.length === 0 ? (
          <p className={styles.freeNone}>
            No tutoring{courseLabel && ` for ${courseLabel}`} fits while you’re free, {formatRange(free)}.{" "}
            {closest ? (
              <>
                Closest on {free.day}: <strong>{formatRange(closest.shift)}</strong> with{" "}
                {closest.tutor.name} in {closest.slot.location}.
              </>
            ) : (
              <>There is none at all on {free.day}, so try another day.</>
            )}
          </p>
        ) : (
          <>
            <p className={styles.fitSummary}>{describePeople(fits, courseLabel !== "")} while you’re free</p>
            {/* Points at the time by place as well as color, for anyone who
                can't see the green. The 15 minutes is one full session, from
                the tutoring rules page. */}
            {index === firstList && (
              <p className={styles.fitHint}>
                {courseLabel === ""
                  ? "Pick your course above to see who can help you."
                  : "Go during the green time above each name, and arrive at least 15 minutes before it ends. No appointment needed."}
              </p>
            )}
            <div className={`${styles.fit} ${styles.fitYou}`}>
              <p className={styles.fitName}>You’re free {formatRange(free)}</p>
              <div className={styles.fitBar} style={hourWidth} aria-hidden="true">
                {hourLabels(whole).map((time) => (
                  <span key={time} className={styles.barHour} style={placeLabel(time, whole)}>
                    {formatMinutes(time).replace(":00", "")}
                  </span>
                ))}
                <span className={styles.barFree} style={place(free, whole)}>
                  You
                </span>
              </div>
            </div>
            <ul className={styles.fitList}>
              {fits.map(({ tutor, courses, slot, shift, shared }) => (
                <li key={`${tutor.id ?? tutor.name}-${shift.start}-${slot.location}`} className={styles.fit}>
                  <div>
                    <p className={styles.fitTime}>{formatRange(shared)}</p>
                    <h3 className={styles.fitName}>
                      <TutorName tutor={tutor} />
                    </h3>
                    <p className={styles.tutorCourses}>{courses.join(", ")}</p>
                    {/* Only when it adds something: the same hours twice is noise. */}
                    {(shift.start !== shared.start || shift.end !== shared.end) && (
                      <p className={styles.fitDetail}>Full shift: {formatRange(shift)}</p>
                    )}
                  </div>
                  <div className={styles.fitBar} style={hourWidth} aria-hidden="true">
                    <span className={styles.barFree} style={place(free, whole)} />
                    <span className={styles.barShift} style={place(shift, whole)} />
                    <span className={styles.barShared} style={place(shared, whole)} />
                  </div>
                  <span className={styles.fitRoom}>
                    <LocationBadge location={slot.location} />
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    );
  });
};

export default FreeTimeResults;
