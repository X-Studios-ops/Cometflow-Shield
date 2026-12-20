import { describe, it, expect, beforeEach } from "vitest";
import { loadSettings, saveSettings, loadTrackerBlockingEnabled, saveTrackerBlockingEnabled } from "./settings";

describe("settings", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("defaults tracker blocking to true", async () => {
    const s = await loadSettings();
    expect(s.trackerBlockingEnabled).toBe(true);
    expect(await loadTrackerBlockingEnabled()).toBe(true);
  });

  it("persists toggle state", async () => {
    await saveTrackerBlockingEnabled(false);
    expect(await loadTrackerBlockingEnabled()).toBe(false);
    const s = await loadSettings();
    expect(s.trackerBlockingEnabled).toBe(false);
  });

  it("merges with defaults", async () => {
    await saveSettings({ showDetailedOnOpen: true, trackerBlockingEnabled: true, adBlockingEnabled: true, warnRiskySites: true, badgeEnabled: true, formGuardEnabled: true });
    const s = await loadSettings();
    expect(s.showDetailedOnOpen).toBe(true);
  });
});
