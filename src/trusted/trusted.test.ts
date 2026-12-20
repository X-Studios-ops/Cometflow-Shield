import { describe, it, expect } from "vitest";
import { isTrustedHost, addTrusted, removeTrusted } from "./index";

describe("trusted sites", () => {
  it("matches exact host", () => {
    expect(isTrustedHost("example.com", ["example.com"])).toBe(true);
  });

  it("matches subdomain", () => {
    expect(isTrustedHost("www.example.com", ["example.com"])).toBe(true);
    expect(isTrustedHost("a.b.example.com", ["example.com"])).toBe(true);
  });

  it("does not match loose substring", () => {
    expect(isTrustedHost("notexample.com", ["example.com"])).toBe(false);
    expect(isTrustedHost("example.com.evil.com", ["example.com"])).toBe(false);
  });

  it("adds and removes", () => {
    let t: string[] = [];
    t = addTrusted(t, "Example.com");
    expect(t).toEqual(["example.com"]);
    t = addTrusted(t, "example.com");
    expect(t).toEqual(["example.com"]);
    t = removeTrusted(t, "example.com");
    expect(t).toEqual([]);
  });
});
