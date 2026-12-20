import { describe, it, expect } from "vitest";
import { appendScanHistory, MAX_HISTORY } from "./history";

describe("scan history", () => {
  it("trims to 50", () => {
    const entries: any[] = [];
    for (let i = 0; i < 55; i++) {
      entries.push({ url: `https://e${i}.com`, level: "Low Risk", score: 0, scannedAt: i, trackersBlocked: 0, adsBlocked: 0 });
    }
    let h: any[] = [];
    for (const e of entries) h = appendScanHistory(h, e);
    expect(h.length).toBe(MAX_HISTORY);
    expect(h[0].scannedAt).toBe(5);
  });
});
