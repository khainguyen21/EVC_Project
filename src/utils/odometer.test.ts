import { describe, expect, it } from "vitest";
import { odometerSlots } from "./odometer";

const keys = (value: string) => odometerSlots(value).map((s) => s.key);

describe("odometerSlots", () => {
  it("splits a whole number into digits, keyed by place from the right", () => {
    expect(odometerSlots("57")).toEqual([
      { key: "i1", char: "5", digit: 5 },
      { key: "i0", char: "7", digit: 7 },
    ]);
  });

  it("keys the decimal part from the left, after a dot", () => {
    expect(odometerSlots("57.75")).toEqual([
      { key: "i1", char: "5", digit: 5 },
      { key: "i0", char: "7", digit: 7 },
      { key: "dot", char: ".", digit: null },
      { key: "f0", char: "7", digit: 7 },
      { key: "f1", char: "5", digit: 5 },
    ]);
  });

  // The point of the keys: the same place keeps the same key, so React keeps
  // that digit's reel and rolls it, instead of making a new one.
  it("keeps ones and tenths in the same slot when the length changes", () => {
    expect(keys("7.5")).toEqual(["i0", "dot", "f0"]);
    expect(keys("12.25")).toEqual(["i1", "i0", "dot", "f0", "f1"]);
    expect(keys("100")).toEqual(["i2", "i1", "i0"]);
  });

  it("handles zero and an empty string", () => {
    expect(odometerSlots("0")).toEqual([{ key: "i0", char: "0", digit: 0 }]);
    expect(odometerSlots("")).toEqual([]);
  });

  it("leaves anything that isn't a digit as plain text", () => {
    expect(odometerSlots("-3")).toEqual([
      { key: "i1", char: "-", digit: null },
      { key: "i0", char: "3", digit: 3 },
    ]);
    expect(odometerSlots("1,200").map((s) => s.digit)).toEqual([1, null, 2, 0, 0]);
  });

  it("never repeats a key", () => {
    for (const v of ["0", "9.99", "123.456", "20", "0.25", "1,234.5"]) {
      const k = keys(v);
      expect(new Set(k).size).toBe(k.length);
    }
  });

  it("matches the hours text the Planner shows", () => {
    // hoursText(3465) is "57.75 h"; the Planner passes "57.75".
    for (const minutes of [0, 15, 45, 60, 90, 1200, 3465, 59 * 60 + 45]) {
      const value = String(+(minutes / 60).toFixed(2));
      expect(odometerSlots(value).map((s) => s.char).join("")).toBe(value);
    }
  });
});
