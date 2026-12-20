import type { Finding, RiskLevel } from "@/shared/types";

const WEIGHTS: Record<Finding["severity"], number> = {
  info: 1,
  low: 5,
  medium: 10,
  high: 20,
  critical: 40,
};

export interface ScoreResult {
  score: number;
  level: RiskLevel;
}

export function scoreRisk(findings: Finding[], knownMalicious: boolean = false): ScoreResult {
  if (knownMalicious) {
    return { score: 100, level: "Critical Risk" };
  }
  let total = 0;
  for (const f of findings) {
    total += WEIGHTS[f.severity] ?? 0;
  }
  // cap
  const score = Math.min(100, Math.max(0, total));
  let level: RiskLevel;
  if (score <= 19) level = "Low Risk";
  else if (score <= 49) level = "Moderate Risk";
  else if (score <= 79) level = "High Risk";
  else level = "Critical Risk";
  return { score, level };
}

export function levelFromScore(score: number): RiskLevel {
  if (score <= 19) return "Low Risk";
  if (score <= 49) return "Moderate Risk";
  if (score <= 79) return "High Risk";
  return "Critical Risk";
}
