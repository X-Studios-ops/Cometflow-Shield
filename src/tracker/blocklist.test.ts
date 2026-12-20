import { describe, it, expect } from "vitest";
import { isTrackerHost, trackerCategory, allTrackerDomains } from "./blocklist";

describe("tracker blocklist", () => {
  it("matches exact tracker domain", () => {
    expect(isTrackerHost("google-analytics.com")).toBe(true);
  });

  it("matches subdomain of tracker", () => {
    expect(isTrackerHost("www.google-analytics.com")).toBe(true);
    expect(isTrackerHost("foo.bar.hotjar.com")).toBe(true);
  });

  it("does not match unrelated domain", () => {
    expect(isTrackerHost("example.com")).toBe(false);
    expect(isTrackerHost("mygoogle-analytics.com")).toBe(false);
  });

  it("normalizes host", () => {
    expect(isTrackerHost("  WWW.Hotjar.COM  ")).toBe(true);
  });

  it("returns category", () => {
    expect(trackerCategory("hotjar.com")).toBe("session");
    expect(trackerCategory("example.com")).toBeNull();
  });

  it("has a useful number of entries", () => {
    expect(allTrackerDomains().length).toBeGreaterThan(50);
  });
});
