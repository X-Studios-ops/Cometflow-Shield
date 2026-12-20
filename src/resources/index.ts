export interface ResourceCounts {
  thirdParty: number;
  sameSite: number;
}

export function classifyResourceHosts(pageHost: string, hosts: string[]): ResourceCounts {
  const ph = pageHost.toLowerCase();
  let thirdParty = 0;
  let sameSite = 0;
  const seen = new Set<string>();
  for (const raw of hosts) {
    const h = (raw || "").toLowerCase();
    if (!h) continue;
    if (seen.has(h)) continue;
    seen.add(h);
    if (h === ph || h.endsWith("." + ph)) sameSite += 1;
    else thirdParty += 1;
  }
  return { thirdParty, sameSite };
}
