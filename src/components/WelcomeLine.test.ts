import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import WelcomeLine from "./WelcomeLine";

describe("WelcomeLine before the browser knows the time", () => {
  it("puts no date in the page code", () => {
    const html = renderToStaticMarkup(createElement(WelcomeLine, {}));
    expect(html).not.toMatch(/Today is|September|2026/);
  });
});
