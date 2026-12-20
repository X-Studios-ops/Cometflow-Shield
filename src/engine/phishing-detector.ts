import type { Finding, UrlParts } from "@/shared/types";
import { analyzeDomain } from "./domain-analyzer";
import { detectImpersonation } from "./impersonation-detector";

const KNOWN_MALICIOUS: Set<string> = new Set([
  "phishing.example",
  "malware.test",
  "evil-phishing.com",
  "login-paypal-secure.example",
]);

function finding(id: string, title: string, severity: Finding["severity"], explanation: string, evidence: string, confidence: number): Finding {
  return { id, title, severity, explanation, evidence, confidence };
}

function dedupe(findings: Finding[]): Finding[] {
  const seen = new Set<string>();
  const out: Finding[] = [];
  for (const f of findings) {
    // dedupe by id + evidence
    const key = f.id + "|" + f.evidence;
    if (seen.has(key)) continue;
    // also dedupe overlapping: if same id already present keep first
    if (out.some((o) => o.id === f.id)) continue;
    seen.add(key);
    out.push(f);
  }
  return out;
}

export function detectPhishing(parts: UrlParts): Finding[] {
  const findings: Finding[] = [];

  // Known malicious domain (critical)
  const reg = parts.registrableDomain.toLowerCase();
  const host = parts.hostname.toLowerCase();
  if (KNOWN_MALICIOUS.has(reg) || KNOWN_MALICIOUS.has(host)) {
    findings.push(
      finding(
        "THREAT-KNOWN-001",
        "Known malicious domain",
        "critical",
        "This domain is on a local list of confirmed malicious domains.",
        `domain=${reg}`,
        1.0,
      ),
    );
  }

  findings.push(...analyzeDomain(parts));
  findings.push(...detectImpersonation(parts));

  // Suspicious subdomain containing brand-like login keywords
  const sub = parts.subdomain.toLowerCase();
  const loginWords = ["login", "signin", "verify", "account", "secure", "update", "banking"];
  if (loginWords.some((w) => sub.includes(w) || parts.pathname.toLowerCase().includes(w))) {
    // only flag if registrable domain not a known major trusted domain
    const trusted = ["google.com", "microsoft.com", "apple.com", "amazon.com", "paypal.com", "facebook.com"];
    if (!trusted.includes(reg)) {
      findings.push(
        finding(
          "URL-LOGIN-001",
          "Login-related keywords in URL",
          "info",
          "The URL contains words commonly used in phishing login pages. This is informational only.",
          `path/subdomain contains login keyword`,
          0.4,
        ),
      );
    }
  }

  return dedupe(findings);
}

export function isKnownMalicious(domain: string): boolean {
  const d = domain.toLowerCase().trim();
  return KNOWN_MALICIOUS.has(d);
}
