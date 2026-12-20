import { describe, it, expect } from "vitest";
import { parseUrl, isIP, isIPv4 } from "./url-parser";

describe("url-parser", () => {
  it("parses a valid https url", () => {
    const r = parseUrl("https://example.com/path?q=1");
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.parts.hostname).toBe("example.com");
      expect(r.parts.protocol).toBe("https");
      expect(r.parts.isIP).toBe(false);
    }
  });

  it("detects invalid url", () => {
    const r = parseUrl("not a url ::::");
    expect(r.ok).toBe(false);
  });

  it("detects empty url", () => {
    const r = parseUrl("");
    expect(r.ok).toBe(false);
  });

  it("rejects non-http protocols", () => {
    const r = parseUrl("edge://extensions");
    expect(r.ok).toBe(false);
    const r2 = parseUrl("chrome://settings");
    expect(r2.ok).toBe(false);
  });

  it("handles url with credentials", () => {
    const r = parseUrl("https://user:pass@example.com/path");
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.parts.hostname).toBe("example.com");
  });

  it("detects IP-based url", () => {
    const r = parseUrl("http://192.168.1.1/login");
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.parts.isIP).toBe(true);
    expect(isIPv4("192.168.1.1")).toBe(true);
    expect(isIP("10.0.0.1")).toBe(true);
  });

  it("detects punycode", () => {
    const r = parseUrl("https://xn--pple-43d.com");
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.parts.isPunycode).toBe(true);
  });

  it("detects unicode", () => {
    const r = parseUrl("https://exämple.com");
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.parts.hasUnicode).toBe(true);
  });
});
