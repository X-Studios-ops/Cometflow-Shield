import type { AnalysisReport, Finding, RiskLevel, UrlParts } from "@/shared/types";
import { parseUrl } from "./url-parser";
import { detectPhishing, isKnownMalicious } from "./phishing-detector";
import { scoreRisk } from "./risk-scorer";

export interface AnalyzeOptions {
  url: string;
}

export function analyzeUrl(raw: string): AnalysisReport {
  const scannedAt = Date.now();
  const parsed = parseUrl(raw);
  if (!parsed.ok) {
    return {
      url: raw,
      valid: false,
      error: parsed.error,
      findings: [],
      score: 0,
      level: "Unknown",
      scannedAt,
      isHttps: false,
      domainAgeUnknown: true,
    };
  }
  const parts: UrlParts = parsed.parts;
  const isHttps = parts.protocol === "https";
  const knownMal = isKnownMalicious(parts.registrableDomain) || isKnownMalicious(parts.hostname);
  const findings: Finding[] = detectPhishing(parts);
  const { score, level } = scoreRisk(findings, knownMal);

  // If no findings and unknown? Still produce a level. But if evidence insufficient, mark Unknown?
  // Per spec: if evidence insufficient return UNKNOWN. We treat empty findings as Low? Actually low risk is fine.
  // However if URL invalid already handled. For valid URL with no signals, Low Risk (0).

  let finalLevel: RiskLevel = level;
  // If nothing could be determined (e.g. no hostname) already invalid.

  return {
    url: parts.href,
    valid: true,
    parts,
    findings,
    score,
    level: finalLevel,
    scannedAt,
    isHttps,
    domainAgeUnknown: true,
  };
}

export { parseUrl } from "./url-parser";
