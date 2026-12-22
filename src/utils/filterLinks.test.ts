import { describe, expect, it } from "vitest";
import { filtersFromQuery, filtersToQuery } from "./filterLinks";

const NONE = { search: "", subject: "", day: "" } as const;

describe("filtersToQuery", () => {
  it("gives nothing when every filter is off", () => {
    expect(filtersToQuery(NONE)).toBe("");
  });

  it("puts in only the filters that are on", () => {
    expect(filtersToQuery({ ...NONE, search: "math 71" })).toBe("?search=math+71");
    expect(filtersToQuery({ ...NONE, search: "math 71", day: "Monday" })).toBe(
      "?search=math+71&day=Monday",
    );
  });

  it("leaves out a search that is only spaces", () => {
    expect(filtersToQuery({ ...NONE, search: "   " })).toBe("");
  });
});

describe("filtersFromQuery", () => {
  it("turns every filter off when the link has none", () => {
    expect(filtersFromQuery("")).toEqual(NONE);
  });

  it("reads the filters in the link", () => {
    expect(filtersFromQuery("?search=math+71&day=Monday")).toEqual({
      ...NONE,
      search: "math 71",
      day: "Monday",
    });
    expect(filtersFromQuery("?subject=Chemistry")).toEqual({ ...NONE, subject: "Chemistry" });
  });

  it("ignores a day that isn't a weekday", () => {
    expect(filtersFromQuery("?day=Funday")).toEqual(NONE);
  });

  it("keeps the search when a link has a search and a subject", () => {
    expect(filtersFromQuery("?subject=Chemistry&search=math+71")).toEqual({
      ...NONE,
      search: "math 71",
    });
  });

  it("accepts a day in any capitals", () => {
    expect(filtersFromQuery("?day=monday")).toEqual({ ...NONE, day: "Monday" });
  });

  it("ignores names it doesn't know, like the ones other sites add", () => {
    expect(filtersFromQuery("?fbclid=abc&search=math+71")).toEqual({ ...NONE, search: "math 71" });
  });

  it("gets back the same filters it put in, even with odd characters", () => {
    for (const text of ["R&B", "a=b", "50%", "C++", "#1", "?day=Monday", "Nguyễn", "<b>", "😀"]) {
      const search = { ...NONE, search: text, day: "Friday" } as const;
      const subject = { ...NONE, subject: text } as const;
      expect(filtersFromQuery(filtersToQuery(search))).toEqual(search);
      expect(filtersFromQuery(filtersToQuery(subject))).toEqual(subject);
    }
  });

  it("never throws on a broken link", () => {
    for (const query of ["?", "?search", "?search=%", "?search=%E0%A4%A", "?&&==&", "?day=Monday&day=Funday"]) {
      expect(() => filtersFromQuery(query)).not.toThrow();
    }
  });
});
