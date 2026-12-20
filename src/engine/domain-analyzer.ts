import type { Finding, UrlParts } from "@/shared/types";

const SUSPICIOUS_TLDS = new Set([
  "tk", "ml", "ga", "cf", "gq", "xyz", "top", "work", "click", "link",
  "info", "biz", "ru", "cn", "zip", "mov",
]);

const STANDARD_PORTS = new Set(["", "80", "443"]);

function finding(
  id: string,
  title: string,
  severity: Finding["severity"],
  explanation: string,
  evidence: string,
  confidence: number,
): Finding {
  return { id, title, severity, explanation, evidence, confidence };
}

export function analyzeDomain(parts: UrlParts): Finding[] {
  const out: Finding[] = [];

  // IP-based URL
  if (parts.isIP) {
    out.push(
      finding(
        "DOM-IP-001",
        "IP-based URL",
        "high",
        "The address uses a raw IP instead of a domain name. Phishing sites often use IPs to avoid domain reputation checks.",
        `hostname=${parts.hostname}`,
        0.9,
      ),
    );
  }

  // Insecure HTTP
  if (parts.protocol === "http") {
    out.push(
      finding(
        "CONN-HTTP-001",
        "Insecure HTTP connection",
        "medium",
        "The page is served over HTTP, not HTTPS. Data sent to this site is not encrypted.",
        `protocol=http`,
        0.95,
      ),
    );
  }

  // Unusual port
  if (!STANDARD_PORTS.has(parts.port)) {
    out.push(
      finding(
        "CONN-PORT-001",
        "Unusual port",
        "medium",
        "The URL uses a non-standard port, which is uncommon for public websites.",
        `port=${parts.port}`,
        0.7,
      ),
    );
  }

  // Excessively long URL
  if (parts.length > 100) {
    out.push(
      finding(
        "URL-LENGTH-001",
        "Excessively long URL",
        "low",
        "Very long URLs can hide malicious parameters or obscure the real destination.",
        `length=${parts.length}`,
        0.6,
      ),
    );
  }
  if (parts.length > 200) {
    // upgrade severity by adding a stronger finding? Instead mark high via separate id
    out.push(
      finding(
        "URL-LENGTH-002",
        "Extremely long URL",
        "medium",
        "The URL is unusually long, increasing the chance of obfuscation.",
        `length=${parts.length}`,
        0.7,
      ),
    );
  }

  // Suspicious subdomain depth / count
  const labelCount = parts.labels.length;
  if (labelCount >= 4) {
    out.push(
      finding(
        "DOM-SUBDOMAIN-001",
        "Deep subdomain chain",
        "medium",
        "The hostname has many subdomain levels, which can be used to mimic a trusted domain.",
        `labels=${parts.labels.join(".")}`,
        0.65,
      ),
    );
  }

  // Suspicious TLD
  if (SUSPICIOUS_TLDS.has(parts.tld.toLowerCase())) {
    out.push(
      finding(
        "DOM-TLD-001",
        "Suspicious top-level domain",
        "low",
        "The top-level domain is frequently abused by low-cost or free hosting used in phishing.",
        `tld=${parts.tld}`,
        0.55,
      ),
    );
  }

  // Hyphen abuse in registrable domain
  const reg = parts.registrableDomain;
  if ((reg.match(/-/g) || []).length >= 3) {
    out.push(
      finding(
        "DOM-HYPHEN-001",
        "Excessive hyphens in domain",
        "low",
        "Multiple hyphens in a domain name can indicate a deceptive or generated hostname.",
        `domain=${reg}`,
        0.55,
      ),
    );
  }

  // Digits in domain (mixed letters/digits) - mild
  if (/[a-z].*\d|\d.*[a-z]/.test(reg) && /\d/.test(reg)) {
    // only flag if registrable domain has digits mixed with letters (common in phishing)
    if (/[a-zA-Z]/.test(reg) && /\d/.test(reg)) {
      out.push(
        finding(
          "DOM-DIGITS-001",
          "Digits mixed into domain name",
          "info",
          "Domain names mixing letters and digits can be used to create lookalike domains.",
          `domain=${reg}`,
          0.4,
        ),
      );
    }
  }

  // Suspicious URL structure: @, double slash in path, data: etc
  if (parts.href.includes("@")) {
    out.push(
      finding(
        "URL-STRUCT-001",
        "URL contains @ symbol",
        "high",
        "An @ in a URL can hide the real host by putting a trusted-looking name before it.",
        `href contains @`,
        0.85,
      ),
    );
  }

  // Query length / params
  if (parts.search.length > 200) {
    out.push(
      finding(
        "URL-QUERY-001",
        "Very long query string",
        "low",
        "A very long query string may carry obfuscated parameters.",
        `queryLength=${parts.search.length}`,
        0.5,
      ),
    );
  }

  return out;
}
