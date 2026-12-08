import { describe, expect, it } from "vitest";
import { analyticsUrl } from "./analyticsUrl";

describe("analyticsUrl", () => {
  it("drops the term code from the tutor form link", () => {
    expect(analyticsUrl("https://evctutoring.com/availability?code=abc123")).toBe(
      "https://evctutoring.com/availability",
    );
  });

  it("drops every query value, not just the code", () => {
    expect(analyticsUrl("https://evctutoring.com/admin/planner?term=4&code=x&y=1")).toBe(
      "https://evctutoring.com/admin/planner",
    );
  });

  it("drops a #section", () => {
    expect(analyticsUrl("https://evctutoring.com/#math")).toBe("https://evctutoring.com/");
  });

  it("drops a code hidden after a #", () => {
    expect(analyticsUrl("https://evctutoring.com/availability#?code=abc")).toBe(
      "https://evctutoring.com/availability",
    );
  });

  it("drops an empty ? or #", () => {
    expect(analyticsUrl("https://evctutoring.com/availability?")).toBe(
      "https://evctutoring.com/availability",
    );
    expect(analyticsUrl("https://evctutoring.com/availability#")).toBe(
      "https://evctutoring.com/availability",
    );
  });

  it("leaves a plain page address alone", () => {
    expect(analyticsUrl("https://evctutoring.com/admin/availability")).toBe(
      "https://evctutoring.com/admin/availability",
    );
    expect(analyticsUrl("https://evctutoring.com/")).toBe("https://evctutoring.com/");
    expect(analyticsUrl("/schedule")).toBe("/schedule");
  });

  it("never lets a code through, whatever the address looks like", () => {
    const pieces = ["/", "availability", "?", "#", "code=", "secret", "&", "=", "%3F", "a"];
    for (let i = 0; i < 2000; i++) {
      let url = "https://evctutoring.com";
      const length = 1 + Math.floor(Math.random() * 8);
      for (let j = 0; j < length; j++) url += pieces[Math.floor(Math.random() * pieces.length)];
      const out = analyticsUrl(url);
      expect(out).not.toMatch(/[?#]/);
      expect(url.startsWith(out)).toBe(true);
    }
  });
});
