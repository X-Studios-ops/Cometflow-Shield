export interface FormGuardInput {
  pageProtocol: string;
  pageHost: string;
  formActionHost: string;
  hasPassword: boolean;
  hasCard: boolean;
  hasFilledPassword: boolean;
  hasFilledCard: boolean;
  pageRiskScore: number | null; // null if unknown
  trusted: boolean;
  enabled: boolean;
}

export interface FormGuardDecision {
  risky: boolean;
  reasons: string[];
  targetHost: string;
}

export function decideFormGuard(input: FormGuardInput): FormGuardDecision {
  const reasons: string[] = [];
  const targetHost = input.formActionHost || input.pageHost;

  if (!input.enabled || input.trusted) {
    return { risky: false, reasons, targetHost };
  }

  const insecurePage = input.pageProtocol !== "https:";
  if (insecurePage && (input.hasPassword || input.hasCard)) {
    reasons.push("This form sends data over an insecure (HTTP) connection.");
  }

  const crossDomain = !!input.formActionHost && input.formActionHost !== input.pageHost;
  if (crossDomain && (input.hasPassword || input.hasCard)) {
    reasons.push(`This form sends data to a different host (${targetHost}).`);
  }

  const moderateOrWorse = input.pageRiskScore !== null && input.pageRiskScore >= 20;
  if (moderateOrWorse && (input.hasFilledPassword || input.hasFilledCard)) {
    reasons.push("This page scored Moderate risk or worse and a sensitive field is filled.");
  }

  return { risky: reasons.length > 0, reasons, targetHost };
}
