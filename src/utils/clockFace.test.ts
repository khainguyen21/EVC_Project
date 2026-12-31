import { describe, expect, it } from "vitest";
import { clockFace } from "./clockFace";

// Minutes since midnight for a 24-hour time, so the cases read like a clock.
const at = (hour: number, minute: number) => hour * 60 + minute;

describe("clockFace", () => {
  it("shows an afternoon time", () => {
    expect(clockFace(at(16, 12))).toEqual({ hour: "4", minute: "12", period: "PM" });
  });

  it("keeps the zero in front of a small minute, but not a small hour", () => {
    expect(clockFace(at(9, 5))).toEqual({ hour: "9", minute: "05", period: "AM" });
  });

  it("calls the hour after midnight 12 AM, not 0", () => {
    expect(clockFace(at(0, 0))).toEqual({ hour: "12", minute: "00", period: "AM" });
    expect(clockFace(at(0, 59))).toEqual({ hour: "12", minute: "59", period: "AM" });
    expect(clockFace(at(1, 0))).toEqual({ hour: "1", minute: "00", period: "AM" });
  });

  it("turns to PM at noon, not at 1", () => {
    expect(clockFace(at(11, 59))).toEqual({ hour: "11", minute: "59", period: "AM" });
    expect(clockFace(at(12, 0))).toEqual({ hour: "12", minute: "00", period: "PM" });
    expect(clockFace(at(13, 0))).toEqual({ hour: "1", minute: "00", period: "PM" });
  });

  it("shows the last minute of the day", () => {
    expect(clockFace(at(23, 59))).toEqual({ hour: "11", minute: "59", period: "PM" });
  });
});
