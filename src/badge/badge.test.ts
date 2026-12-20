import { describe, it, expect } from "vitest";
import { badgeForTab, levelColor } from "./index";

describe("badge", () => {
  it("disabled returns empty", () => {
    const b = badgeForTab(false, 5, "Low Risk", 0);
    expect(b.text).toBe("");
  });

  it("shows count when blocked", () => {
    const b = badgeForTab(true, 3, "Low Risk", 0);
    expect(b.text).toBe("3");
  });

  it("shows ! for critical with no count", () => {
    const b = badgeForTab(true, 0, "Critical Risk", 90);
    expect(b.text).toBe("!");
  });

  it("color follows level", () => {
    expect(levelColor("High Risk")).toBe("#f97316");
  });
});
