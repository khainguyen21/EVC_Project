"use client";

import { WEEKDAYS, type Weekday } from "@/utils/centerHours";
import type { Shift } from "@/utils/planner";
import { useGlidePill } from "@/hooks/useGlidePill";
import Odometer from "@/components/motion/Odometer";
import motion from "@/components/motion/motion.module.css";
import { hoursNumber } from "./format";

const TABS = [...WEEKDAYS, "Week"] as const;

interface Props {
  day: Weekday;
  showWeek: boolean;
  shifts: Shift[];
  onPick: (tab: (typeof TABS)[number]) => void;
}

/**
 * The planner's Monday–Friday and Week tabs, each with its planned hours.
 * The green pill slides to the chosen tab, and the hours roll when shifts move.
 */
export default function DayTabs({ day, showWeek, shifts, onPick }: Props) {
  const active = showWeek ? TABS.length - 1 : WEEKDAYS.indexOf(day);
  const { pillRef, itemRef } = useGlidePill(active);

  return (
    <div style={{ position: "relative", display: "flex", gap: 6 }}>
      <span
        ref={pillRef}
        className={motion.pill}
        style={{ background: "#ecfdf5", border: "1px solid #059669", boxSizing: "border-box" }}
        aria-hidden="true"
      />
      {TABS.map((tab, i) => {
        const counted = tab === "Week" ? shifts : shifts.filter((s) => s.day === tab);
        const isActive = i === active;
        return (
          <button
            key={tab}
            ref={itemRef(i)}
            onClick={() => onPick(tab)}
            aria-pressed={isActive}
            style={{
              position: "relative",
              // The chosen tab is see-through, so the pill behind it shows.
              zIndex: isActive ? 2 : undefined,
              padding: "8px 14px",
              borderRadius: 10,
              border: isActive ? "1px solid #059669" : "1px solid #e2e8f0",
              background: isActive ? "transparent" : "white",
              color: isActive ? "#047857" : "#334155",
              fontWeight: 700,
              fontSize: "0.85rem",
              cursor: "pointer",
              marginLeft: tab === "Week" ? 8 : 0,
              transition: "color var(--motion-base) var(--ease-out)",
            }}
          >
            {tab}
            <span style={{ fontWeight: 500, color: "#64748b", marginLeft: 6 }}>
              <Odometer value={hoursNumber(counted.reduce((sum, s) => sum + s.end - s.start, 0))} /> h
            </span>
          </button>
        );
      })}
    </div>
  );
}
