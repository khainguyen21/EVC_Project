"use client";

import { useEffect, useMemo, useState } from "react";
import { Printer } from "lucide-react";
import type { Term, Tutor } from "@/types";
import {
  buildPrintSchedule,
  campusLocations,
  printHeading,
  printLocations,
  printTitle,
  termDateRange,
  type PrintedDate,
  type PrintPerson,
  type PrintSection,
} from "@/utils/printSchedule";
import { updatedLine } from "@/utils/updatedLine";
import {
  readContactLine,
  readPrintBuildings,
  saveContactLine,
  savePrintBuildings,
} from "@/lib/printSettings";

const cardStyle: React.CSSProperties = {
  padding: "24px",
  backgroundColor: "white",
  borderRadius: "24px",
  border: "1px solid #e2e8f0",
  boxShadow: "0 10px 30px -10px rgba(0,0,0,0.05)",
};

const labelStyle: React.CSSProperties = {
  display: "block",
  fontWeight: 700,
  color: "#0f172a",
  marginBottom: "10px",
};

// The colors of William's Word document: green for the MSRC, blue for Biology.
const GREEN = "#00b050";
const BLUE = "#5b9bd5";
// The colors of the EVC website team's schedule, used for the top part.
const INTRO_GREEN = "#70ad47";
const INTRO_BLUE = "#4472c4";
const NETTUTOR_VIDEO_URL = "https://youtu.be/VlrPU34FzuY";

// Printing shows only the sheet: no sidebar, no controls, no page padding.
const PRINT_CSS = `
  @media print {
    body:has(.print-sheet) aside, .print-controls { display: none !important; }
    body:has(.print-sheet) main { padding: 0 !important; overflow: visible !important; }
    .admin-content:has(.print-sheet) { max-width: none !important; }
    .print-sheet {
      box-shadow: none !important;
      border: 0 !important;
      border-radius: 0 !important;
      padding: 0 !important;
      margin: 0 !important;
      max-width: none !important;
      /* Chrome otherwise darkens Biology's light blue to save ink. */
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
  }
`;

export default function PrintSchedulePage() {
  const [tutors, setTutors] = useState<Tutor[] | null>(null);
  const [term, setTerm] = useState<Pick<Term, "name" | "startDate" | "endDate"> | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [ticked, setTicked] = useState<string[]>([]);
  const [contact, setContact] = useState("");

  useEffect(() => {
    let stale = false;
    Promise.all([
      fetch("/api/tutors").then((res) => (res.ok ? res.json() : Promise.reject(res))),
      // Without a term the title just leaves it out, so a failure here is fine.
      fetch("/api/term")
        .then((res) => (res.ok ? res.json() : { term: null }))
        .catch(() => ({ term: null })),
      // Same for when the schedule last changed: the sheet leaves that line out.
      fetch("/api/settings")
        .then((res) => (res.ok ? res.json() : { scheduleLastUpdated: null }))
        .catch(() => ({ scheduleLastUpdated: null })),
    ])
      .then(([{ tutors }, { term }, { scheduleLastUpdated }]) => {
        if (stale) return;
        setTutors(tutors);
        setTerm(term ?? null);
        setLastUpdated(scheduleLastUpdated ?? null);
        setTicked(readPrintBuildings());
        setContact(readContactLine());
      })
      .catch(() => {
        if (!stale) setLoadFailed(true);
      });
    return () => {
      stale = true;
    };
  }, []);

  const locations = useMemo(() => (tutors ? printLocations(tutors) : []), [tutors]);
  // A remembered room that's no longer on the schedule would change the title.
  const chosen = locations.filter((l) => ticked.includes(l));
  const sections = tutors ? buildPrintSchedule(tutors, chosen) : [];
  const termName = term?.name ?? null;
  const title = printTitle(termName, chosen);

  // Chrome names the saved PDF after the page title.
  useEffect(() => {
    const previous = document.title;
    document.title = title;
    return () => {
      document.title = previous;
    };
  }, [title]);

  function toggle(location: string) {
    const next = chosen.includes(location)
      ? chosen.filter((l) => l !== location)
      : locations.filter((l) => l === location || chosen.includes(l));
    setTicked(next);
    savePrintBuildings(next);
  }

  const canPrint = chosen.length > 0 && sections.length > 0;

  return (
    <>
      <style>{PRINT_CSS}</style>
      <div className="print-controls">
        <div style={{ marginBottom: "32px" }}>
          <h1
            style={{
              fontSize: "2.5rem",
              fontWeight: "800",
              color: "#0f172a",
              letterSpacing: "-0.03em",
              marginBottom: "8px",
            }}
          >
            Print Schedule
          </h1>
          <p style={{ color: "#64748b", fontSize: "1.1rem" }}>
            Print the schedule for the wall, or pick &ldquo;Save as PDF&rdquo; in the print
            window to send it to the EVC website team. It shows what is on the public schedule
            now.
          </p>
        </div>

        {loadFailed ? (
          <div style={{ ...cardStyle, color: "#991b1b" }}>
            Could not load the schedule. Refresh the page to try again.
          </div>
        ) : tutors === null ? (
          <div style={{ ...cardStyle, color: "#64748b" }}>Loading the schedule…</div>
        ) : (
          <div style={{ ...cardStyle, display: "grid", gap: "24px" }}>
            <fieldset style={{ border: 0 }}>
              <legend style={labelStyle}>Buildings to print</legend>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "12px 24px" }}>
                {locations.map((location) => (
                  <label
                    key={location}
                    style={{ display: "flex", alignItems: "center", gap: "8px", color: "#334155", cursor: "pointer" }}
                  >
                    <input
                      type="checkbox"
                      checked={chosen.includes(location)}
                      onChange={() => toggle(location)}
                      style={{ width: "18px", height: "18px", accentColor: "#10b981" }}
                    />
                    {location}
                  </label>
                ))}
              </div>
            </fieldset>

            <label style={{ display: "block" }}>
              <span style={labelStyle}>Contact line at the end (optional)</span>
              <input
                type="text"
                value={contact}
                onChange={(e) => {
                  setContact(e.target.value);
                  saveContactLine(e.target.value);
                }}
                placeholder="For example: Please contact the MSRC program coordinator, name and email, for any questions."
                style={{
                  width: "100%",
                  padding: "12px 14px",
                  border: "1px solid #cbd5e1",
                  borderRadius: "12px",
                  fontSize: "1rem",
                  color: "#0f172a",
                }}
              />
              <span style={{ display: "block", color: "#64748b", fontSize: "0.9rem", marginTop: "6px" }}>
                Remembered on this computer.
              </span>
            </label>

            <div style={{ display: "flex", alignItems: "center", gap: "16px", flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => window.print()}
                disabled={!canPrint}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "12px 24px",
                  background: canPrint ? "#10b981" : "#cbd5e1",
                  color: "white",
                  border: "none",
                  borderRadius: "12px",
                  fontWeight: 600,
                  fontSize: "1rem",
                  cursor: canPrint ? "pointer" : "not-allowed",
                }}
              >
                <Printer size={18} />
                Print
              </button>
              <span style={{ color: "#64748b" }}>
                {chosen.length === 0
                  ? "Tick at least one building."
                  : sections.length === 0
                    ? "Nobody has hours in the ticked buildings."
                    : "The preview below is what prints."}
              </span>
            </div>
          </div>
        )}
      </div>

      {tutors && !loadFailed && (
        <article
          className="print-sheet"
          style={{
            maxWidth: "8.5in",
            margin: "32px auto 0",
            padding: "0.6in",
            background: "white",
            color: "#000",
            border: "1px solid #e2e8f0",
            borderRadius: "4px",
            boxShadow: "0 10px 30px -10px rgba(0,0,0,0.15)",
            fontFamily: 'Calibri, Carlito, "Segoe UI", Arial, sans-serif',
            lineHeight: 1.3,
          }}
        >
          <PrintedIntro
            heading={printHeading(termName, chosen)}
            updated={updatedLine(lastUpdated)}
            dates={termDateRange(term?.startDate, term?.endDate)}
            rooms={campusLocations(chosen)}
          />
          {sections.map((section) => (
            <PrintedSection key={section.field} section={section} />
          ))}
          {contact.trim() && (
            <p style={{ fontFamily: "Arial, sans-serif", fontSize: "11pt", marginTop: "36pt" }}>
              {contact.trim()}
            </p>
          )}
        </article>
      )}
    </>
  );
}

/**
 * The top of the sheet, copied from the EVC website team's schedule: a green
 * title and drop-in note, then "1." where the rooms are and "2." NetTutor, in
 * their words (William asked for online tutoring first, 2026-11-25). The
 * video address is written out, since a printed link can't be clicked.
 */
function PrintedIntro({
  heading,
  updated,
  dates,
  rooms,
}: {
  heading: string;
  updated: string | null;
  dates: { from: PrintedDate; to: PrintedDate } | null;
  rooms: string;
}) {
  const bullet: React.CSSProperties = { marginBottom: "1pt" };
  return (
    <section style={{ breakInside: "avoid" }}>
      <h1
        style={{
          color: INTRO_GREEN,
          fontSize: "16pt",
          fontWeight: 700,
          fontStyle: "italic",
          lineHeight: 1.2,
        }}
      >
        {heading} –
      </h1>
      {updated && (
        <p style={{ fontSize: "12pt", fontWeight: 700, margin: "2pt 0 4pt" }}>{updated}</p>
      )}
      <p style={{ color: INTRO_GREEN, fontSize: "14pt", lineHeight: 1.35 }}>
        Students can access our EVC tutoring team during the below drop-in days and times
        {dates && (
          <>
            {" "}
            from{" "}
            <strong>
              <PrintedDay date={dates.from} /> - <PrintedDay date={dates.to} />
            </strong>
          </>
        )}
        . Tutors are available for drop-in tutoring on a first come, first served basis.{" "}
        <strong>Please note location next to name and schedule.</strong>
      </p>
      <ol
        style={{
          color: INTRO_BLUE,
          fontSize: "14pt",
          lineHeight: 1.35,
          paddingLeft: "40pt",
          marginTop: "12pt",
          listStyle: "decimal",
        }}
      >
        <li style={{ marginBottom: "10pt" }}>
          On Campus tutors are located in {rooms} unless otherwise noted.
        </li>
        <li>
          <em>NetTutor</em> Online Tutoring (all subjects)
        </li>
      </ol>
      <ul
        style={{
          color: "#000",
          fontSize: "10pt",
          paddingLeft: "22pt",
          marginTop: "2pt",
          listStyle: "disc",
        }}
      >
        <li style={bullet}>
          EVC students can also access NetTutor by logging into the Canvas course they need
          tutoring for.
        </li>
        <li style={bullet}>Open Pisces/NetTutor Online Tutoring on the Canvas left hand navigation.</li>
        <li style={bullet}>
          Open NetTutor to see all subjects tutored. Then click on the subject (Math Statistics,
          for example) to see the drop-in schedule for that subject in the upper right-hand corner.
        </li>
        <li style={bullet}>
          During drop-in hours for the subject, meet with a tutor live, schedule an appointment
          with a tutor, OR Drop off a Question for feedback.
        </li>
        <li style={bullet}>
          When meeting with a live tutor, follow the tutor&rsquo;s instructions to receive tutoring
          through the Drawing Canvas and/or video chat.
        </li>
        <li style={bullet}>
          Please also note the{" "}
          <strong>Writing and Paper Center (Drop Off Papers Here) option</strong> located at the
          bottom of the <em>Subjects</em> page if you wish to drop off a paper for feedback.
        </li>
        <li style={bullet}>
          Watch the brief NetTutor YouTube link (click on CC for captions):{" "}
          <a href={NETTUTOR_VIDEO_URL} style={{ color: INTRO_BLUE, textDecoration: "underline" }}>
            {NETTUTOR_VIDEO_URL}
          </a>
        </li>
      </ul>
    </section>
  );
}

/** "August 31st" with the "st" raised, or "December 10th, 2026". */
function PrintedDay({ date }: { date: PrintedDate }) {
  return (
    <>
      {date.date}
      <sup style={{ fontSize: "0.6em" }}>{date.suffix}</sup>
      {date.year !== null && `, ${date.year}`}
    </>
  );
}

function PrintedSection({ section }: { section: PrintSection }) {
  const color = section.locations.every((l) => l === "SQ-231") ? BLUE : GREEN;
  const [first, ...rest] = section.people;
  return (
    <section style={{ marginTop: "20pt" }}>
      {/* Together, so a heading never ends a page on its own. */}
      <div style={{ breakInside: "avoid" }}>
        <h2 style={{ color, fontSize: "14pt", fontWeight: 700, marginBottom: "8pt" }}>
          {section.field} ({section.room})
        </h2>
        <PrintedPerson person={first} />
      </div>
      {rest.map((person, i) => (
        <PrintedPerson key={i} person={person} />
      ))}
    </section>
  );
}

function PrintedPerson({ person }: { person: PrintPerson }) {
  const detail = person.detail ? ` (${person.detail})` : "";

  if (person.type === "professor") {
    return (
      <p style={{ fontSize: "12pt", marginBottom: "8pt", breakInside: "avoid" }}>
        <strong>
          {person.name}
          {detail}
        </strong>
        {" – "}
        {person.hours[0]}
      </p>
    );
  }

  if (person.type === "staff") {
    return (
      <p style={{ fontSize: "11pt", marginBottom: "8pt", breakInside: "avoid" }}>
        {person.name}
        <span style={{ fontSize: "9pt" }}>
          {detail}
          {" – "}
          {person.hours[0]}
        </span>
      </p>
    );
  }

  return (
    <div style={{ marginBottom: "8pt", breakInside: "avoid" }}>
      <p style={{ fontSize: "10pt", marginBottom: "4pt" }}>
        {person.name}
        {person.detail ? `, ${person.detail}` : ""}:
      </p>
      <ul style={{ fontSize: "11pt", paddingLeft: "32pt", listStyle: "disc" }}>
        {person.hours.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>
  );
}
