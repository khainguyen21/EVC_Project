"use client";

import { useState } from "react";
import {
  changeFreeTime,
  firstFreeTime,
  nextFreeTime,
  type FreeTime,
} from "@/utils/freeTimes";

/** "day" is the normal schedule; "free" lists only what fits the student's free times. */
export type ScheduleMode = "day" | "free";

/** The "When I'm free" switch and the free times the student has entered. */
export function useFreeTimes() {
  const [mode, setMode] = useState<ScheduleMode>("day");
  // Null until the switch is first used, which is when we know the day to start on.
  const [freeTimes, setFreeTimes] = useState<FreeTime[] | null>(null);

  return {
    mode,
    freeTimes: freeTimes ?? [],
    changeMode: (next: ScheduleMode, startDay: string | undefined) => {
      setMode(next);
      if (next === "free") setFreeTimes((times) => times ?? [firstFreeTime(startDay)]);
    },
    addFreeTime: () =>
      setFreeTimes((times) => [...(times ?? []), nextFreeTime(times ?? [])]),
    changeFreeTimeAt: (index: number, change: Partial<FreeTime>) =>
      setFreeTimes((times) =>
        (times ?? []).map((time, i) => (i === index ? changeFreeTime(time, change) : time)),
      ),
    removeFreeTime: (index: number) =>
      setFreeTimes((times) => (times ?? []).filter((_, i) => i !== index)),
  };
}
