export function normalizeHost(host: string): string {
  let h = host.trim();
  try {
    if (/^[a-z]+:\/\//i.test(h)) {
      h = new URL(h).hostname;
    }
  } catch {
    /* keep raw */
  }
  return h.toLowerCase().trim().replace(/^www\./, "");
}

export function isTrustedHost(host: string, trusted: string[]): boolean {
  const h = normalizeHost(host);
  if (!h) return false;
  for (const t of trusted) {
    const d = normalizeHost(t);
    if (!d) continue;
    if (h === d || h.endsWith("." + d)) return true;
  }
  return false;
}

export function addTrusted(trusted: string[], domain: string): string[] {
  const d = normalizeHost(domain);
  if (!d) return trusted;
  if (trusted.some((t) => normalizeHost(t) === d)) return trusted;
  return [...trusted, d];
}

export function removeTrusted(trusted: string[], domain: string): string[] {
  const d = normalizeHost(domain);
  return trusted.filter((t) => normalizeHost(t) !== d);
}
