"use client";

import { useState } from "react";
import DrawnCheck from "@/components/motion/DrawnCheck";
import sign from "@/components/SchedulePage.module.css";
import page from "@/components/PublicPage.module.css";
import { formatMinutes } from "@/utils/freeTimes";
import {
  addDays,
  describeDayOff,
  shortDay,
  timeRange,
  timesInside,
  type DatedShift,
  type SavedDayOff,
} from "@/utils/daysOff";
import styles from "./DayOffForm.module.css";

interface Visitor {
  firstName: string;
  shifts: DatedShift[];
  saved: SavedDayOff[];
}

type Times = { start: number; end: number };

const keyOf = (date: string, start: number) => `${date} ${start}`;

async function post<T>(path: string, body: object): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Network error. Check your connection and try again.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error ?? `Something went wrong (${res.status}).`);
  return data as T;
}

/**
 * A tutor's day off in two steps: their student ID, then their own shifts to
 * tick. Coming back with the same ID shows what they sent, so they can cancel.
 */
export default function DayOffForm({ code }: { code: string }) {
  const [studentId, setStudentId] = useState("");
  const [visitor, setVisitor] = useState<Visitor | null>(null);
  const [picked, setPicked] = useState<Map<string, Times>>(new Map());
  const [showAll, setShowAll] = useState(false);
  const [message, setMessage] = useState<{ title: string; lines: string[] } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => post<Visitor>("/api/days-off/lookup", { code, studentId });

  /** Runs one request at a time and shows whatever goes wrong. */
  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  const findShifts = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{7}$/.test(studentId.trim())) {
      setError("Your student ID is 7 digits.");
      return;
    }
    run(async () => setVisitor(await load()));
  };

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      const shifts = [...picked].map(([key, times]) => {
        const [date, shiftStart] = key.split(" ");
        return { date, shiftStart: Number(shiftStart), ...times };
      });
      const { saved } = await post<{ saved: SavedDayOff[] }>("/api/days-off", {
        code,
        studentId,
        shifts,
      });
      setPicked(new Map());
      setMessage({ title: "Sent. William will get an email.", lines: saved.map(describeDayOff) });
      window.scrollTo({ top: 0, behavior: "smooth" });
      setVisitor(await load());
    });
  };

  const cancel = (item: SavedDayOff) =>
    run(async () => {
      await post("/api/days-off/cancel", { code, studentId, id: item.id });
      setMessage({ title: "Cancelled. You’re working:", lines: [describeDayOff(item)] });
      setVisitor(await load());
    });

  const problem = error && (
    <div className="avail-form__banner" role="alert">
      {error}
    </div>
  );

  if (!visitor) {
    return (
      <form className="avail-form" onSubmit={findShifts} noValidate>
        <div className={`avail-form__field ${styles.idField}`}>
          <label className="avail-form__label" htmlFor="day-off-id">
            Student ID
          </label>
          <input
            id="day-off-id"
            className="avail-form__input"
            value={studentId}
            onChange={(e) => {
              setStudentId(e.target.value);
              setError("");
            }}
            inputMode="numeric"
            autoComplete="off"
            maxLength={7}
          />
        </div>
        {problem}
        <button type="submit" className="avail-form__submit" disabled={busy}>
          {busy ? "Looking…" : "Show my shifts"}
        </button>
      </form>
    );
  }

  const off = new Set(visitor.saved.map((s) => keyOf(s.date, s.shiftStart)));
  const open = visitor.shifts.filter((s) => !off.has(keyOf(s.date, s.start)));
  // Most days off are soon; two weeks keeps the list short enough to read.
  const cutoff = open.length > 0 ? addDays(open[0].date, 14) : "";
  const shown = showAll ? open : open.filter((s) => s.date < cutoff);

  const toggle = (shift: DatedShift) =>
    setPicked((current) => {
      const next = new Map(current);
      const key = keyOf(shift.date, shift.start);
      if (!next.delete(key)) next.set(key, { start: shift.start, end: shift.end });
      return next;
    });

  const changeTimes = (key: string, change: Partial<Times>) =>
    setPicked((current) => new Map(current).set(key, { ...current.get(key)!, ...change }));

  return (
    <form className="avail-form" onSubmit={send}>
      {message ? (
        <div className={`${page.callout} ${styles.flush}`} role="status">
          <h2 className={page.boxTitle}>
            <DrawnCheck className={page.boxTitleIcon} size={24} />
            {message.title}
          </h2>
          {message.lines.map((line) => (
            <p key={line} className={page.boxText}>
              {line}
            </p>
          ))}
        </div>
      ) : (
        <p className={styles.hello}>Hi {visitor.firstName}!</p>
      )}

      {problem}

      {visitor.saved.length > 0 && (
        <section aria-labelledby="off-title">
          <div className={sign.subjectHead}>
            <h2 id="off-title" className={sign.subjectTitle}>
              You’re off
            </h2>
          </div>
          <ul className={styles.list}>
            {visitor.saved.map((item) => (
              <li key={item.id} className={styles.row}>
                <span className={styles.what}>
                  <strong>{shortDay(item.date)}</strong>{" "}
                  <span className={styles.time}>{timeRange(item)}</span>
                  <span className={styles.room}>{item.location}</span>
                </span>
                <button
                  type="button"
                  className={styles.cancel}
                  onClick={() => cancel(item)}
                  disabled={busy}
                  aria-label={`I can work on ${shortDay(item.date)}`}
                >
                  I can work
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="shifts-title">
        <div className={sign.subjectHead}>
          <h2 id="shifts-title" className={sign.subjectTitle}>
            Your next shifts
          </h2>
        </div>
        {open.length === 0 ? (
          <p className={styles.none}>
            You have no {visitor.saved.length > 0 ? "other " : ""}shifts coming up.
          </p>
        ) : (
          <ul className={styles.list}>
            {shown.map((shift) => {
              const key = keyOf(shift.date, shift.start);
              const times = picked.get(key);
              const marks = timesInside(shift);
              return (
                <li key={key} className={styles.item}>
                  <label className={styles.row}>
                    <input type="checkbox" checked={!!times} onChange={() => toggle(shift)} />
                    <span className={styles.what}>
                      <strong>{shortDay(shift.date)}</strong>{" "}
                  <span className={styles.time}>{timeRange(shift)}</span>
                      <span className={styles.room}>{shift.location}</span>
                    </span>
                  </label>
                  {times && (
                    <div className={styles.times}>
                      <label>
                        Off from
                        <select
                          className="avail-form__select"
                          value={times.start}
                          onChange={(e) => changeTimes(key, { start: Number(e.target.value) })}
                        >
                          {marks
                            .filter((t) => t < times.end)
                            .map((t) => (
                              <option key={t} value={t}>
                                {formatMinutes(t)}
                              </option>
                            ))}
                        </select>
                      </label>
                      <label>
                        until
                        <select
                          className="avail-form__select"
                          value={times.end}
                          onChange={(e) => changeTimes(key, { end: Number(e.target.value) })}
                        >
                          {marks
                            .filter((t) => t > times.start)
                            .map((t) => (
                              <option key={t} value={t}>
                                {formatMinutes(t)}
                              </option>
                            ))}
                        </select>
                      </label>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {shown.length < open.length && (
          <button
            type="button"
            className={`avail-form__add-row ${styles.more}`}
            onClick={() => setShowAll(true)}
          >
            Show later dates
          </button>
        )}
      </section>

      {open.length > 0 && (
        <button type="submit" className="avail-form__submit" disabled={busy || picked.size === 0}>
          {busy
            ? "Sending…"
            : picked.size === 0
              ? "Pick a shift first"
              : `Tell William I’m off (${picked.size} ${picked.size === 1 ? "shift" : "shifts"})`}
        </button>
      )}
    </form>
  );
}
