import type { UrlParts } from "@/shared/types";

const IPV4_RE = /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)$/;

export function isIPv4(host: string): boolean {
  return IPV4_RE.test(host);
}

export function isIPv6(host: string): boolean {
  // host may be wrapped in brackets
  const h = host.replace(/^\[|\]$/g, "");
  return h.includes(":") && /^[0-9a-fA-F:]+$/.test(h) && h.length > 2;
}

export function isIP(host: string): boolean {
  return isIPv4(host) || isIPv6(host);
}

export function hasNonAscii(s: string): boolean {
  for (let i = 0; i < s.length; i++) {
    if (s.charCodeAt(i) > 127) return true;
  }
  return false;
}

export function isPunycodeLabel(label: string): boolean {
  return /^xn--/i.test(label);
}

export function parseUrl(raw: string): { ok: true; parts: UrlParts } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, error: "Empty URL" };
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    // try adding scheme
    try {
      url = new URL("https://" + trimmed);
    } catch {
      return { ok: false, error: "Invalid URL" };
    }
  }
  if (!url.protocol || !url.hostname) {
    return { ok: false, error: "Invalid URL: missing host" };
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return { ok: false, error: "Unsupported protocol" };
  }
  const hostname = url.hostname.toLowerCase();
  const labels = hostname.split(".").filter(Boolean);
  const isPunycode = labels.some(isPunycodeLabel);
  const hasUnicode = hasNonAscii(trimmed) || hasNonAscii(hostname) || hasNonAscii(url.href);
  // registrable domain: last two labels (or 3 for co.uk-ish not handled; keep simple)
  let registrableDomain = hostname;
  let subdomain = "";
  if (labels.length >= 2) {
    registrableDomain = labels.slice(-2).join(".");
    subdomain = labels.slice(0, -2).join(".");
  } else if (labels.length === 1) {
    registrableDomain = labels[0];
  }
  const tld = labels.length ? labels[labels.length - 1] : "";

  const parts: UrlParts = {
    raw: trimmed,
    href: url.href,
    protocol: url.protocol.replace(":", ""),
    hostname,
    port: url.port,
    pathname: url.pathname,
    search: url.search,
    hash: url.hash,
    isIP: isIP(hostname),
    isPunycode,
    hasUnicode,
    labels,
    tld,
    registrableDomain,
    subdomain,
    length: url.href.length,
  };
  return { ok: true, parts };
}

export function normalizeHost(host: string): string {
  return host.toLowerCase().replace(/^www\./, "");
}
