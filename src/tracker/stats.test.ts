import { describe, it, expect } from "vitest";
import {
  dateKey,
  recordBlock,
  recordScan,
  last7Days,
  aggregateWeekly,
  addDays,
} from "./stats";

describe("tracker stats", () => {
  it("recordBlock increments count and domain", () => {
    const s = recordBlock([], "2026-12-20", "tracker.com");
    expect(s.length).toBe(1);
    expect(s[0].trackersBlocked).toBe(1);
    expect(s[0].blockedDomains["tracker.com"]).toBe(1);
    const s2 = recordBlock(s, "2026-12-20", "tracker.com");
    expect(s2[0].trackersBlocked).toBe(2);
    expect(s2[0].blockedDomains["tracker.com"]).toBe(2);
  });

  it("recordScan counts high risk", () => {
    const s = recordScan([], "2026-12-20", "High Risk");
    expect(s[0].sitesScanned).toBe(1);
    expect(s[0].highRiskSites).toBe(1);
    const s2 = recordScan(s, "2026-12-20", "Low Risk");
    expect(s2[0].sitesScanned).toBe(2);
    expect(s2[0].highRiskSites).toBe(1);
  });

  it("last7Days fills missing days with zeros", () => {
    const days = last7Days([], "2026-12-20");
    expect(days.length).toBe(7);
    expect(days[6].date).toBe("2026-12-20");
    expect(days[0].date).toBe("2026-12-14");
    expect(days[0].trackersBlocked).toBe(0);
  });

  it("aggregateWeekly sums and top trackers", () => {
    let stats: any[] = [];
    stats = recordBlock(stats, "2026-12-20", "a.com");
    stats = recordBlock(stats, "2026-12-20", "a.com");
    stats = recordBlock(stats, "2026-12-19", "b.com");
    stats = recordScan(stats, "2026-12-20", "Critical Risk");
    const days = last7Days(stats, "2026-12-20");
    const w = aggregateWeekly(days);
    expect(w.totalBlocked).toBe(3);
    expect(w.sitesScanned).toBe(1);
    expect(w.highRiskSites).toBe(1);
    expect(w.topTrackers[0].domain).toBe("a.com");
    expect(w.topTrackers[0].count).toBe(2);
  });

  it("dateKey returns YYYY-MM-DD", () => {
    const k = dateKey(new Date("2026-12-20T10:00:00").getTime());
    expect(k).toBe("2026-12-20");
  });

  it("addDays works across month", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
  });
});
