import {
  describePeople,
  formatRange,
  type FitKind,
  type FreeTimeResult,
} from "@/utils/freeTimes";
import type { CampusNow } from "@/utils/availability";
import { missedPart, shiftDaysOff, shortDay } from "@/utils/daysOff";
import DayOffNotes from "./DayOffNotes";
import LocationBadge from "./LocationBadge";
import { TutorName } from "./TutorCard";
import styles from "./SchedulePage.module.css";

interface Props {
  results: FreeTimeResult[];
  /** What the student searched or picked, or "" for any course. */
  courseLabel: string;
  kind: FitKind;
  /** Set outside the term, when nobody should go yet. */
  closedNote: { title: string; text: string } | null;
  clock?: CampusNow;
}

/**
 * The free times list: one sign per free time, then who can help and when to
 * go. The time to go is written out as "Go 1:00 PM – 2:30 PM", so there is
 * nothing to work out from a picture or a color.
 */
const FreeTimeResults = ({ results, courseLabel, kind, closedNote, clock }: Props) => {
  if (results.length === 0) {
    return (
      <p className={styles.freeNone}>Add a time you’re free to see what fits.</p>
    );
  }

  // The instruction is the same for every day, so only the first list gets it.
  const firstList = results.findIndex(({ fits }) => fits.length > 0);

  return results.map(({ free, fits, away, closest, holiday }, index) => (
    <section key={index} className={styles.subject}>
      <div className={`${styles.subjectHead} ${styles.freeSign}`}>
        <h2 className={styles.subjectTitle}>{free.day}</h2>
        <span className={styles.subjectCount}>
          <span className={styles.phoneHidden}>You’re free </span>
          {formatRange(free)}
        </span>
      </div>

      {/* The banner says this too, but it's out of sight by the time a student
          reads the list. */}
      {closedNote && index === 0 && (
        <p className={styles.fitClosed}>
          <strong>{closedNote.title}</strong> {closedNote.text}
        </p>
      )}

      {holiday ? (
        <p className={styles.fitClosed}>
          <strong>Closed for {holiday.name}</strong> on {shortDay(holiday.date)}. Try
          another day.
        </p>
      ) : fits.length === 0 ? (
        <p className={styles.freeNone}>
          No tutoring{courseLabel && ` for ${courseLabel}`} fits this time.{" "}
          {closest ? (
            <>
              Closest on {free.day}: <strong>{formatRange(closest.shift)}</strong> with{" "}
              {closest.tutor.name} in {closest.slot.location}.
            </>
          ) : away.length > 0 ? (
            <>
              {away.length === 1 ? "The person below is" : "The people below are"} off, so
              try another day.
            </>
          ) : (
            <>There is none at all on {free.day}, so try another day.</>
          )}
        </p>
      ) : (
        <>
          <p className={styles.fitSummary}>
            {describePeople(fits, kind)}
          </p>
          {index === firstList && (courseLabel === "" || !closedNote) && (
            // 15 minutes is one full session, from the tutoring rules page.
            <p className={styles.fitHint}>
              {courseLabel === "" ? (
                "Pick your course above to see who can help you."
              ) : (
                <>
                  Arrive at least <strong>15 minutes</strong> before the end time. No
                  appointment needed.
                </>
              )}
            </p>
          )}
          <ul className={`${styles.tutorGrid} ${styles.fitList}`}>
            {fits.map(({ tutor, courses, slot, shift, shared }) => (
              <li
                key={`${tutor.id ?? tutor.name}-${shift.start}-${slot.location}`}
                className={styles.tutor}
              >
                <div className={styles.fitHead}>
                  <p className={styles.fitTime}>
                    {!closedNote && "Go "}
                    {formatRange(shared)}
                  </p>
                  <LocationBadge location={slot.location} />
                </div>
                <h3 className={styles.tutorName}>
                  <TutorName tutor={tutor} />
                </h3>
                <p className={styles.tutorCourses}>{courses.join(", ")}</p>
                {clock && (
                  <DayOffNotes
                    slot={slot}
                    daysOff={shiftDaysOff(slot, tutor.daysOff, clock)}
                    now={clock}
                  />
                )}
                {/* Only when it adds something: the same hours twice is noise. */}
                {(shift.start !== shared.start || shift.end !== shared.end) && (
                  <p className={styles.fitDetail}>Full shift: {formatRange(shift)}</p>
                )}
              </li>
            ))}
          </ul>
        </>
      )}

      {/* Usually there at this time, so say why they're missing from the list. */}
      {away.length > 0 && (
        <ul className={`${styles.tutorGrid} ${styles.fitList}`}>
          {away.map(({ tutor, courses, slot, shift, off }) => {
            const missed = missedPart(slot, off);
            return (
              <li
                key={`${tutor.id ?? tutor.name}-${shift.start}-${slot.location}`}
                className={styles.tutor}
              >
                <div className={styles.fitHead}>
                  <p className={`${styles.fitTime} ${styles.fitAway}`}>
                    Not here <span className={styles.offPart}>{shortDay(off.date)}</span>
                    {missed !== "whole shift" && (
                      <>
                        , <span className={styles.offPart}>{missed}</span>
                      </>
                    )}
                  </p>
                  <LocationBadge location={slot.location} />
                </div>
                <h3 className={styles.tutorName}>
                  <TutorName tutor={tutor} />
                </h3>
                <p className={styles.tutorCourses}>{courses.join(", ")}</p>
                {/* The heading already gives this date, so only the later ones. */}
                {clock && (
                  <DayOffNotes
                    slot={slot}
                    daysOff={shiftDaysOff(slot, tutor.daysOff, clock).filter(
                      ({ date }) => date !== off.date,
                    )}
                    now={clock}
                  />
                )}
                <p className={styles.fitDetail}>Usual shift: {formatRange(shift)}</p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  ));
};

export default FreeTimeResults;
