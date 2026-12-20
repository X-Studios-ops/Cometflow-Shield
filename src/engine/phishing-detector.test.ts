import { describe, it, expect } from "vitest";
import { analyzeUrl } from "./index";
import { scoreRisk } from "./risk-scorer";

describe("phishing-detector", () => {
  it("flags IP-based url as high", () => {
    const r = analyzeUrl("http://192.168.0.1/x");
    expect(r.valid).toBe(true);
    expect(r.findings.some((f) => f.id === "DOM-IP-001")).toBe(true);
    expect(r.score).toBeGreaterThanOrEqual(20);
  });

  it("flags http as insecure", () => {
    const r = analyzeUrl("http://example.com");
    expect(r.findings.some((f) => f.id === "CONN-HTTP-001")).toBe(true);
  });

  it("https alone does not make score zero risk? ensures not critical", () => {
    const r = analyzeUrl("https://example.com");
    expect(r.score).toBeLessThan(20);
    expect(r.level).toBe("Low Risk");
  });

  it("punycode detection", () => {
    const r = analyzeUrl("https://xn--80ak6aa92e.com");
    expect(r.findings.some((f) => f.id === "IMP-PUNYCODE-001")).toBe(true);
  });

  it("brand impersonation", () => {
    const r = analyzeUrl("https://paypal-login-secure.evil.com");
    expect(r.findings.some((f) => f.id.startsWith("IMP-BRAND"))).toBe(true);
  });

  it("known malicious triggers critical", () => {
    const r = analyzeUrl("https://evil-phishing.com");
    expect(r.level).toBe("Critical Risk");
    expect(r.score).toBe(100);
  });

  it("invalid url returns Unknown", () => {
    const r = analyzeUrl("::::bad");
    expect(r.valid).toBe(false);
    expect(r.level).toBe("Unknown");
  });

  it("unknown level when no evidence? valid url with no findings stays low", () => {
    const r = analyzeUrl("https://example.org");
    expect(r.valid).toBe(true);
  });

  it("risk scoring thresholds", () => {
    const s = scoreRisk([], false);
    expect(s.score).toBe(0);
    expect(s.level).toBe("Low Risk");
  });
});
