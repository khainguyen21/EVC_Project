"use client";

import { useState } from "react";
import {
  changeFreeTime,
  firstFreeTime,
  nextFreeTime,
  type FreeTime,
} from "@/utils/freeTimes";

/** Whether the page lists only what fits the student's free times, and those times. */
export function useFreeTimes() {
  const [freeMode, setFreeMode] = useState(false);
  // Null until first opened, which is when we know the day to start on. Kept
  // when closed, so coming back doesn't mean typing them again.
  const [freeTimes, setFreeTimes] = useState<FreeTime[] | null>(null);

  return {
    freeMode,
    freeTimes: freeTimes ?? [],
    openFreeTimes: (startDay: string | undefined) => {
      setFreeMode(true);
      setFreeTimes((times) => times ?? [firstFreeTime(startDay)]);
    },
    closeFreeTimes: () => setFreeMode(false),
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
