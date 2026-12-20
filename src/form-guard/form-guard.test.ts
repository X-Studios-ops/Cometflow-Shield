import { describe, it, expect } from "vitest";
import { decideFormGuard } from "./index";

describe("form guard", () => {
  it("not risky on https same host", () => {
    const d = decideFormGuard({ pageProtocol: "https:", pageHost: "example.com", formActionHost: "example.com", hasPassword: true, hasCard: false, hasFilledPassword: true, hasFilledCard: false, pageRiskScore: 10, trusted: false, enabled: true });
    expect(d.risky).toBe(false);
  });

  it("risky on http with password", () => {
    const d = decideFormGuard({ pageProtocol: "http:", pageHost: "example.com", formActionHost: "example.com", hasPassword: true, hasCard: false, hasFilledPassword: true, hasFilledCard: false, pageRiskScore: 10, trusted: false, enabled: true });
    expect(d.risky).toBe(true);
  });

  it("risky on cross-domain", () => {
    const d = decideFormGuard({ pageProtocol: "https:", pageHost: "example.com", formActionHost: "evil.com", hasPassword: true, hasCard: false, hasFilledPassword: true, hasFilledCard: false, pageRiskScore: 10, trusted: false, enabled: true });
    expect(d.risky).toBe(true);
    expect(d.targetHost).toBe("evil.com");
  });

  it("trusted skips", () => {
    const d = decideFormGuard({ pageProtocol: "http:", pageHost: "example.com", formActionHost: "example.com", hasPassword: true, hasCard: false, hasFilledPassword: true, hasFilledCard: false, pageRiskScore: 10, trusted: true, enabled: true });
    expect(d.risky).toBe(false);
  });

  it("disabled skips", () => {
    const d = decideFormGuard({ pageProtocol: "http:", pageHost: "example.com", formActionHost: "example.com", hasPassword: true, hasCard: false, hasFilledPassword: true, hasFilledCard: false, pageRiskScore: 10, trusted: false, enabled: false });
    expect(d.risky).toBe(false);
  });

  it("moderate page with filled password risky", () => {
    const d = decideFormGuard({ pageProtocol: "https:", pageHost: "example.com", formActionHost: "example.com", hasPassword: true, hasCard: false, hasFilledPassword: true, hasFilledCard: false, pageRiskScore: 30, trusted: false, enabled: true });
    expect(d.risky).toBe(true);
  });
});
