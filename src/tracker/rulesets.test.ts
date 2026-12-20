import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it, expect } from "vitest";

function loadRules(name: string) {
  const raw = readFileSync(resolve(process.cwd(), "public/rules", name), "utf8");
  return JSON.parse(raw) as { version: number; rules: any[] };
}

function domainFrom(rule: any): string {
  const f: string = rule.condition.urlFilter;
  return f.replace(/^\|\|/, "").replace(/\^$/, "");
}

const DOMAIN_RE = /^[a-z0-9][a-z0-9.-]*[a-z0-9]$/i;

describe("rulesets", () => {
  it("trackers ruleset is valid", () => {
    const data = loadRules("trackers.json");
    const rules = data.rules;
    expect(rules.length).toBeGreaterThanOrEqual(180);
    const ids = rules.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    const domains = rules.map(domainFrom);
    expect(new Set(domains).size).toBe(domains.length);
    for (const r of rules) {
      expect(typeof r.id).toBe("number");
      expect(r.priority).toBe(1);
      expect(r.action.type).toBe("block");
      expect(typeof r.condition.urlFilter).toBe("string");
      expect(Array.isArray(r.condition.resourceTypes)).toBe(true);
      expect(r.condition.resourceTypes.length).toBeGreaterThan(0);
      const d = domainFrom(r);
      expect(DOMAIN_RE.test(d)).toBe(true);
      expect(d).not.toContain("*");
      expect(d).not.toContain("/");
      expect(d).toContain(".");
    }
    console.log("tracker rules:", rules.length);
  });

  it("ads ruleset is valid", () => {
    const data = loadRules("ads.json");
    const rules = data.rules;
    expect(rules.length).toBeGreaterThanOrEqual(180);
    const ids = rules.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    const domains = rules.map(domainFrom);
    expect(new Set(domains).size).toBe(domains.length);
    for (const r of rules) {
      expect(typeof r.id).toBe("number");
      expect(r.priority).toBe(1);
      expect(r.action.type).toBe("block");
      expect(typeof r.condition.urlFilter).toBe("string");
      expect(Array.isArray(r.condition.resourceTypes)).toBe(true);
      expect(r.condition.resourceTypes.length).toBeGreaterThan(0);
      const d = domainFrom(r);
      expect(DOMAIN_RE.test(d)).toBe(true);
      expect(d).not.toContain("*");
      expect(d).not.toContain("/");
      expect(d).toContain(".");
    }
    console.log("ad rules:", rules.length);
  });

  it("has no overlap between tracker and ad domains", () => {
    const t = loadRules("trackers.json").rules.map(domainFrom);
    const a = loadRules("ads.json").rules.map(domainFrom);
    const overlap = t.filter((d) => a.includes(d));
    expect(overlap).toEqual([]);
  });

  it("rule ids are in valid ranges", () => {
    for (const name of ["trackers.json", "ads.json"]) {
      const rules = loadRules(name).rules;
      const ids = rules.map((r) => r.id).sort((x, y) => x - y);
      expect(ids[0]).toBe(1);
      expect(ids[ids.length - 1]).toBe(rules.length);
    }
  });
});
