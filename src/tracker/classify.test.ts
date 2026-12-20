import { describe, it, expect } from "vitest";
import { classifyBlocked, isAdHost, isTrackerHost } from "./blocklist";

describe("tracker/ad classification", () => {
  it("classifies tracker domain", () => {
    expect(classifyBlocked("google-analytics.com")).toBe("tracker");
  });

  it("classifies ad domain", () => {
    expect(classifyBlocked("doubleclick.net")).toBe("ad");
  });

  it("returns null for unknown", () => {
    expect(classifyBlocked("example.com")).toBeNull();
  });

  it("isAdHost and isTrackerHost are disjoint", () => {
    expect(isAdHost("doubleclick.net")).toBe(true);
    expect(isTrackerHost("doubleclick.net")).toBe(false);
    expect(isTrackerHost("hotjar.com")).toBe(true);
    expect(isAdHost("hotjar.com")).toBe(false);
  });
});
