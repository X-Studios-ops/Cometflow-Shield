import { describe, it, expect } from "vitest";
import { analyzeUrl } from "./index";

describe("warning threshold", () => {
  it("flags known malicious as critical (warn)", () => {
    const r = analyzeUrl("https://evil-phishing.com");
    expect(r.score).toBeGreaterThanOrEqual(50);
  });

  it("does not warn for low-risk site", () => {
    const r = analyzeUrl("https://example.com");
    expect(r.score).toBeLessThan(50);
  });
});
