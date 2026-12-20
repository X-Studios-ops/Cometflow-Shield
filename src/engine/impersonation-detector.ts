import type { Finding, UrlParts } from "@/shared/types";

const BRANDS: { name: string; official: string[] }[] = [
  { name: "paypal", official: ["paypal.com"] },
  { name: "google", official: ["google.com"] },
  { name: "microsoft", official: ["microsoft.com", "live.com", "outlook.com"] },
  { name: "apple", official: ["apple.com", "icloud.com"] },
  { name: "amazon", official: ["amazon.com"] },
  { name: "facebook", official: ["facebook.com", "fb.com"] },
  { name: "instagram", official: ["instagram.com"] },
  { name: "netflix", official: ["netflix.com"] },
  { name: "bank", official: [] },
  { name: "chase", official: ["chase.com"] },
  { name: "wellsfargo", official: ["wellsfargo.com"] },
  { name: "citibank", official: ["citibank.com", "citi.com"] },
];

const CONFUSABLES: Record<string, string> = {
  "а": "a", // cyrillic
  "е": "e",
  "о": "o",
  "р": "p",
  "с": "c",
  "х": "x",
  "і": "i",
  "ј": "j",
  "ѕ": "s",
  " kontakte": "",
};

function finding(id: string, title: string, severity: Finding["severity"], explanation: string, evidence: string, confidence: number): Finding {
  return { id, title, severity, explanation, evidence, confidence };
}

export function detectImpersonation(parts: UrlParts): Finding[] {
  const out: Finding[] = [];

  // Punycode
  if (parts.isPunycode) {
    out.push(
      finding(
        "IMP-PUNYCODE-001",
        "Punycode domain",
        "high",
        "The domain uses Punycode (xn--), which can hide lookalike characters.",
        `hostname=${parts.hostname}`,
        0.85,
      ),
    );
  }

  // Unicode / non-ascii
  if (parts.hasUnicode) {
    // check for confusable characters
    let confusable = false;
    for (const ch of parts.hostname) {
      if (CONFUSABLES[ch]) confusable = true;
    }
    out.push(
      finding(
        confusable ? "IMP-HOMOGLYPH-001" : "IMP-UNICODE-001",
        confusable ? "Unicode lookalike characters" : "Non-ASCII characters in domain",
        "high",
        confusable
          ? "The domain contains characters that look like Latin letters, a common phishing trick."
          : "The domain contains non-ASCII characters, which can be used to impersonate trusted sites.",
        `hostname=${parts.hostname}`,
        confusable ? 0.9 : 0.75,
      ),
    );
  }

  // Brand impersonation: brand keyword present but registrable domain not official
  const hostLower = parts.hostname.toLowerCase();
  const reg = parts.registrableDomain.toLowerCase();
  for (const brand of BRANDS) {
    if (hostLower.includes(brand.name)) {
      const isOfficial = brand.official.includes(reg);
      if (!isOfficial && brand.official.length > 0) {
        out.push(
          finding(
            "IMP-BRAND-001",
            "Possible brand impersonation",
            "high",
            `The hostname contains "${brand.name}" but the registrable domain is not an official ${brand.name} domain.`,
            `hostname=${parts.hostname}, registrable=${reg}`,
            0.8,
          ),
        );
        break;
      }
      // brand keyword in subdomain but registrable not brand
      if (parts.subdomain.toLowerCase().includes(brand.name) && !brand.official.includes(reg)) {
        // avoid duplicate: only if not already added
        if (!out.some((f) => f.id === "IMP-BRAND-001")) {
          out.push(
            finding(
              "IMP-BRAND-002",
              "Brand name in subdomain",
              "medium",
              `A trusted brand name appears in a subdomain, but the registrable domain differs. This can mislead users.`,
              `subdomain=${parts.subdomain}, registrable=${reg}`,
              0.75,
            ),
          );
        }
      }
    }
  }

  // Misleading brand-like domain patterns: hyphenated brand variants
  for (const brand of BRANDS) {
    if (brand.official.length === 0) continue;
    const variant = reg.replace(/[^a-z]/g, "");
    if (variant.includes(brand.name) && !brand.official.includes(reg)) {
      if (!out.some((f) => f.id.startsWith("IMP-BRAND"))) {
        out.push(
          finding(
            "IMP-BRAND-003",
            "Brand-like domain pattern",
            "medium",
            "The domain resembles a known brand name but is not the official domain.",
            `registrable=${reg}`,
            0.65,
          ),
        );
      }
    }
  }

  return out;
}
