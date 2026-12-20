import type { Finding } from "@/shared/types";

export interface FormInfo {
  hasPassword: boolean;
  hasCard: boolean;
  actionHost: string;
  pageHost: string;
}

export interface PageData {
  protocol: string;
  forms: FormInfo[];
  hiddenIframeCount: number;
  mixedContentCount: number;
}

function finding(id: string, title: string, severity: Finding["severity"], explanation: string, evidence: string, confidence: number): Finding {
  return { id, title, severity, explanation, evidence, confidence };
}

export function analyzePageChecks(data: PageData): Finding[] {
  const findings: Finding[] = [];
  const insecure = data.protocol !== "https:";

  for (const form of data.forms) {
    if (form.hasPassword && insecure) {
      findings.push(
        finding(
          "PAGE-PASSWORD-HTTP-001",
          "Password form on insecure page",
          "high",
          "A password field was found on an HTTP page. Credentials may be exposed in transit.",
          "protocol=http, password input present",
          0.9,
        ),
      );
    }
    if (form.hasCard && insecure) {
      findings.push(
        finding(
          "PAGE-CARD-HTTP-001",
          "Card input on insecure page",
          "high",
          "A payment card field was found on an HTTP page.",
          "protocol=http, card input present",
          0.9,
        ),
      );
    }
    const crossDomain = form.actionHost && form.pageHost && form.actionHost !== form.pageHost;
    if ((form.hasPassword || form.hasCard) && crossDomain) {
      findings.push(
        finding(
          "PAGE-FORM-CROSSDOMAIN-001",
          "Form posts to a different domain",
          "medium",
          "A sensitive form submits data to a domain different from the page.",
          `page=${form.pageHost}, action=${form.actionHost}`,
          0.8,
        ),
      );
    }
  }

  if (data.mixedContentCount > 0) {
    findings.push(
      finding(
        "PAGE-MIXED-CONTENT-001",
        "Mixed content on secure page",
        "medium",
        "Some resources load over HTTP on an HTTPS page, which weakens security.",
        `mixedContent=${Math.min(data.mixedContentCount, 20)}`,
        0.7,
      ),
    );
  }

  if (data.hiddenIframeCount > 0) {
    findings.push(
      finding(
        "PAGE-HIDDEN-IFRAME-001",
        "Hidden iframes detected",
        "medium",
        "The page contains hidden or zero-size iframes, which can be used for clickjacking or tracking.",
        `hiddenIframes=${data.hiddenIframeCount}`,
        0.7,
      ),
    );
  }

  // dedupe by id
  const seen = new Set<string>();
  const out: Finding[] = [];
  for (const f of findings) {
    if (seen.has(f.id)) continue;
    seen.add(f.id);
    out.push(f);
  }
  return out;
}
