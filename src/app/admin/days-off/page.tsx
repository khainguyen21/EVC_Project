"use client";

import { useCallback, useEffect, useState } from "react";
import { Copy, Link2, Trash2 } from "lucide-react";
import ConfirmModal from "@/components/admin/ConfirmModal";
import { useToast } from "@/components/admin/ToastProvider";
import { overpass } from "@/components/fonts";
import { adminFetch, errorMessage } from "@/lib/adminFetch";
import { shortDay, timeRange, type DatedShift } from "@/utils/daysOff";
import look from "@/components/admin/AdminDashboard.module.css";
import styles from "./daysOff.module.css";

type Entry = DatedShift & { id: number; name: string };
type Data = { today: string; code: string | null; daysOff: Entry[] };
type Ask = { message: string; confirmLabel: string; icon: string; onConfirm: () => void };

export default function DaysOffAdminPage() {
  const { showToast } = useToast();
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [ask, setAsk] = useState<Ask | null>(null);

  const load = useCallback(
    () =>
      adminFetch<Data>("/api/days-off")
        .then((loaded) => {
          setData(loaded);
          setFailed(false);
        })
        .catch(() => setFailed(true)),
    [],
  );

  useEffect(() => {
    load();
  }, [load]);

  const change = async (url: string, method: "POST" | "DELETE", done: string) => {
    setAsk(null);
    try {
      await adminFetch(url, { method });
      showToast(done, "success");
    } catch (error) {
      showToast(errorMessage(error, "That didn't work. Please try again."), "error");
    }
    load();
  };

  const link = data?.code
    ? `${window.location.origin}/days-off?code=${encodeURIComponent(data.code)}`
    : null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link!);
      showToast("Link copied. Paste it into your email to tutors.", "success");
    } catch {
      showToast("Couldn't copy it. Select the link and copy it by hand.", "error");
    }
  };

  const days = [...new Set(data?.daysOff.map((entry) => entry.date))];

  return (
    <div className={`${overpass.variable} ${look.page}`}>
      {ask && <ConfirmModal {...ask} onCancel={() => setAsk(null)} />}

      <h1 className={styles.title}>Days Off</h1>
      <p className={styles.lede}>
        Tutors tell you here when they can&apos;t make a shift. You get an email each time, and the
        website shows students that they&apos;re off.
      </p>

      {failed ? (
        <div className={styles.panel} role="alert">
          <p>The days off didn&apos;t load.</p>
          <button type="button" className={look.button} onClick={load}>
            Try again
          </button>
        </div>
      ) : !data ? (
        <p className={styles.muted}>Loading…</p>
      ) : (
        <>
          <section className={styles.panel} aria-labelledby="link-title">
            <h2 id="link-title" className={styles.heading}>
              Link for tutors
            </h2>
            {link ? (
              <>
                <code className={styles.link}>{link}</code>
                <div className={styles.actions}>
                  <button type="button" className={look.buttonPrimary} onClick={copy}>
                    <Copy size={16} aria-hidden="true" /> Copy link
                  </button>
                  <button
                    type="button"
                    className={look.button}
                    onClick={() =>
                      setAsk({
                        message: "Make a new link? The old one stops working, so you'll need to send tutors the new one.",
                        confirmLabel: "Yes, make a new link",
                        icon: "🔗",
                        onConfirm: () =>
                          change("/api/days-off/link", "POST", "New link made. The old one no longer works."),
                      })
                    }
                  >
                    New link
                  </button>
                  <button
                    type="button"
                    className={look.button}
                    onClick={() =>
                      setAsk({
                        message: "Turn off the form? Tutors can't send days off until you turn it on again with a new link.",
                        confirmLabel: "Yes, turn it off",
                        icon: "🔒",
                        onConfirm: () => change("/api/days-off/link", "DELETE", "The form is off."),
                      })
                    }
                  >
                    Turn off
                  </button>
                </div>
              </>
            ) : (
              <>
                <p>The form is off. Turn it on to get a link you can email to your tutors.</p>
                <div className={styles.actions}>
                  <button
                    type="button"
                    className={look.buttonPrimary}
                    onClick={() => change("/api/days-off/link", "POST", "The form is on. Copy the link below.")}
                  >
                    <Link2 size={16} aria-hidden="true" /> Turn on the form
                  </button>
                </div>
              </>
            )}
          </section>

          <section className={styles.panel} aria-labelledby="off-title">
            <h2 id="off-title" className={styles.heading}>
              Who&apos;s off
            </h2>
            {days.length === 0 ? (
              <p className={styles.muted}>Nobody is off right now.</p>
            ) : (
              days.map((date) => (
                <div key={date} className={styles.day}>
                  <h3 className={styles.date}>
                    {shortDay(date)}
                    {date === data.today && <span className={styles.today}>Today</span>}
                  </h3>
                  <ul className={styles.list}>
                    {data.daysOff
                      .filter((entry) => entry.date === date)
                      .map((entry) => (
                        <li key={entry.id} className={styles.row}>
                          <strong className={styles.name}>{entry.name}</strong>
                          <span className={styles.time}>{timeRange(entry)}</span>
                          <span className={styles.muted}>{entry.location}</span>
                          <button
                            type="button"
                            className={styles.remove}
                            aria-label={`Remove ${entry.name}'s day off on ${shortDay(date)}`}
                            onClick={() =>
                              setAsk({
                                message: `Remove ${entry.name}'s day off on ${shortDay(date)}? The website will show them as working. They won't get an email.`,
                                confirmLabel: "Yes, remove it",
                                icon: "🗑️",
                                onConfirm: () =>
                                  change(`/api/days-off/${entry.id}`, "DELETE", "Day off removed."),
                              })
                            }
                          >
                            <Trash2 size={16} aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                  </ul>
                </div>
              ))
            )}
          </section>
        </>
      )}
    </div>
  );
}
