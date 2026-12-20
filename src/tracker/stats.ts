export interface DailyStats {
  date: string;
  trackersBlocked: number;
  adsBlocked: number;
  sitesScanned: number;
  highRiskSites: number;
  warnedSites: number;
  blockedDomains: Record<string, number>;
  blockedDomainTypes?: Record<string, "tracker" | "ad">;
}

export interface WeeklySummary {
  days: DailyStats[];
  totalBlocked: number;
  trackersBlocked: number;
  adsBlocked: number;
  sitesScanned: number;
  highRiskSites: number;
  warnedSites: number;
  topTrackers: { domain: string; count: number }[];
}

export function dateKey(ts: number = Date.now()): string {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function emptyDay(date: string): DailyStats {
  return { date, trackersBlocked: 0, adsBlocked: 0, sitesScanned: 0, highRiskSites: 0, warnedSites: 0, blockedDomains: {} };
}

export function ensureDay(stats: DailyStats[], date: string): DailyStats[] {
  if (stats.some((s) => s.date === date)) return stats;
  return [...stats, emptyDay(date)];
}

export function recordBlock(stats: DailyStats[], date: string, domain: string, type: "tracker" | "ad" = "tracker"): DailyStats[] {
  const d = domain.toLowerCase();
  const idx = stats.findIndex((s) => s.date === date);
  if (idx === -1) {
    const day = emptyDay(date);
    if (type === "ad") day.adsBlocked = 1; else day.trackersBlocked = 1;
    day.blockedDomains[d] = (day.blockedDomains[d] ?? 0) + 1;
    const types = { ...(day.blockedDomainTypes ?? {}) };
    types[d] = type;
    day.blockedDomainTypes = types;
    return [...stats, day];
  }
  const next = stats.map((s, i) => {
    if (i !== idx) return s;
    const bd = { ...s.blockedDomains };
    bd[d] = (bd[d] ?? 0) + 1;
    const types = { ...(s.blockedDomainTypes ?? {}) };
    types[d] = type;
    return {
      ...s,
      trackersBlocked: s.trackersBlocked + (type === "tracker" ? 1 : 0),
      adsBlocked: s.adsBlocked + (type === "ad" ? 1 : 0),
      blockedDomains: bd,
      blockedDomainTypes: types,
    };
  });
  return next;
}

export function recordScan(stats: DailyStats[], date: string, level: string): DailyStats[] {
  const high = level === "High Risk" || level === "Critical Risk";
  const idx = stats.findIndex((s) => s.date === date);
  if (idx === -1) {
    const day = emptyDay(date);
    day.sitesScanned = 1;
    if (high) day.highRiskSites = 1;
    return [...stats, day];
  }
  const next = stats.map((s, i) => {
    if (i !== idx) return s;
    return {
      ...s,
      sitesScanned: s.sitesScanned + 1,
      highRiskSites: s.highRiskSites + (high ? 1 : 0),
    };
  });
  return next;
}

export function addDays(dateStr: string, n: number): string {
  const d = new Date(dateStr + "T00:00:00");
  d.setDate(d.getDate() + n);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function last7Days(stats: DailyStats[], today: string): DailyStats[] {
  const out: DailyStats[] = [];
  for (let i = 6; i >= 0; i--) {
    const date = addDays(today, -i);
    const found = stats.find((s) => s.date === date);
    out.push(found ? { ...found, blockedDomains: { ...found.blockedDomains } } : emptyDay(date));
  }
  return out;
}

export function aggregateWeekly(days: DailyStats[]): WeeklySummary {
  let totalBlocked = 0;
  let trackersBlocked = 0;
  let adsBlocked = 0;
  let sitesScanned = 0;
  let highRiskSites = 0;
  let warnedSites = 0;
  const domainCounts: Record<string, number> = {};
  for (const d of days) {
    totalBlocked += d.trackersBlocked + d.adsBlocked;
    trackersBlocked += d.trackersBlocked;
    adsBlocked += d.adsBlocked;
    sitesScanned += d.sitesScanned;
    highRiskSites += d.highRiskSites;
    warnedSites += d.warnedSites;
    for (const [dom, c] of Object.entries(d.blockedDomains)) {
      domainCounts[dom] = (domainCounts[dom] ?? 0) + c;
    }
  }
  const topTrackers = Object.entries(domainCounts)
    .map(([domain, count]) => ({ domain, count }))
    .sort((a, b) => b.count - a.count || a.domain.localeCompare(b.domain))
    .slice(0, 10);
  return { days, totalBlocked, trackersBlocked, adsBlocked, sitesScanned, highRiskSites, warnedSites, topTrackers };
}


export function recordWarned(stats: DailyStats[], date: string): DailyStats[] {
  const idx = stats.findIndex((s) => s.date === date);
  if (idx === -1) {
    const day = emptyDay(date);
    day.warnedSites = 1;
    return [...stats, day];
  }
  const next = stats.map((s, i) => {
    if (i !== idx) return s;
    return { ...s, warnedSites: s.warnedSites + 1 };
  });
  return next;
}
