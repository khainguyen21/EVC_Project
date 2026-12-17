"use client";

import { WEEKDAYS, type Weekday } from "@/utils/centerHours";
import type { Shift } from "@/utils/planner";
import Odometer from "@/components/motion/Odometer";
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
 * The hours roll to the new number when shifts move.
 */
export default function DayTabs({ day, showWeek, shifts, onPick }: Props) {
  const active = showWeek ? TABS.length - 1 : WEEKDAYS.indexOf(day);

  return (
    <div style={{ display: "flex", gap: 6 }}>
      {TABS.map((tab, i) => {
        const counted = tab === "Week" ? shifts : shifts.filter((s) => s.day === tab);
        const isActive = i === active;
        return (
          <button
            key={tab}
            onClick={() => onPick(tab)}
            aria-pressed={isActive}
            style={{
              padding: "8px 14px",
              borderRadius: 10,
              border: isActive ? "1px solid #059669" : "1px solid #e2e8f0",
              background: isActive ? "#ecfdf5" : "white",
              color: isActive ? "#047857" : "#334155",
              fontWeight: 700,
              fontSize: "0.85rem",
              cursor: "pointer",
              marginLeft: tab === "Week" ? 8 : 0,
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
