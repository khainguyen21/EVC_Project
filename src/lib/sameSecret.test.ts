import { describe, expect, it } from "vitest";
import { sameSecret } from "./sameSecret";

describe("sameSecret", () => {
  it("accepts only the exact secret", () => {
    expect(sameSecret("Correct horse", "Correct horse")).toBe(true);
    for (const wrong of ["correct horse", "Correct horse ", "Correct", "", "Correct horse2"]) {
      expect(sameSecret(wrong, "Correct horse")).toBe(false);
    }
  });

  it("never matches when the secret isn't set", () => {
    for (const typed of ["", "undefined", undefined, null]) {
      expect(sameSecret(typed, undefined)).toBe(false);
      expect(sameSecret(typed, "")).toBe(false);
    }
  });

  it("refuses anything that isn't text", () => {
    expect(sameSecret(new File(["x"], "x"), "x")).toBe(false);
    expect(sameSecret(["x"], "x")).toBe(false);
  });
});
