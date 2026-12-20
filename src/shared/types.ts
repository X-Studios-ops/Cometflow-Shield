export type Severity = "info" | "low" | "medium" | "high" | "critical";

export type RiskLevel = "Low Risk" | "Moderate Risk" | "High Risk" | "Critical Risk" | "Unknown";

export interface Finding {
  id: string;
  title: string;
  severity: Severity;
  explanation: string;
  evidence: string;
  confidence: number; // 0..1
}

export interface UrlParts {
  raw: string;
  href: string;
  protocol: string;
  hostname: string;
  port: string;
  pathname: string;
  search: string;
  hash: string;
  isIP: boolean;
  isPunycode: boolean;
  hasUnicode: boolean;
  labels: string[];
  tld: string;
  registrableDomain: string;
  subdomain: string;
  length: number;
}

export interface AnalysisReport {
  url: string;
  valid: boolean;
  error?: string;
  parts?: UrlParts;
  findings: Finding[];
  score: number; // 0..100
  level: RiskLevel;
  scannedAt: number;
  isHttps: boolean;
  domainAgeUnknown: boolean;
}

export interface StoredScan {
  url: string;
  score: number;
  level: RiskLevel;
  scannedAt: number;
  findings: Finding[];
}
