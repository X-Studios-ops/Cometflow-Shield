import type { AnalysisReport, Finding } from "@/shared/types";

export function explainFinding(f: Finding): string {
  return `${f.title}: ${f.explanation} (evidence: ${f.evidence})`;
}

export function summarizeReport(report: AnalysisReport): string {
  if (!report.valid) {
    return `Could not analyze this URL: ${report.error ?? "unknown error"}.`;
  }
  if (report.findings.length === 0) {
    return "No suspicious signals were detected by the local rules. This does not guarantee the site is safe.";
  }
  const parts = report.findings.map((f) => `${f.title}`).join("; ");
  return `Detected ${report.findings.length} signal(s): ${parts}. Risk score ${report.score}/100 (${report.level}).`;
}

export function connectionSummary(isHttps: boolean): string {
  return isHttps
    ? "Connection uses HTTPS. This encrypts data in transit but does not prove the site is legitimate."
    : "Connection uses HTTP. Data is not encrypted.";
}
