import { describe, it, expect } from "vitest";
import { analyzeUrl } from "./engine";

describe("context menu link analysis", () => {
  it("analyzes a link url without navigation", () => {
    const r = analyzeUrl("http://192.168.0.1/login");
    expect(r.valid).toBe(true);
    expect(r.findings.length).toBeGreaterThan(0);
  });
});
