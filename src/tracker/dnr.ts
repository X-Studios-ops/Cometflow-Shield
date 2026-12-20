export const TRACKERS_RULESET_ID = "trackers_ruleset";
export const ADS_RULESET_ID = "ads_ruleset";
export const RULESET_ID = TRACKERS_RULESET_ID;

function hasDnr(): boolean {
  return typeof chrome !== "undefined" && !!chrome.declarativeNetRequest;
}

export async function setRulesetEnabled(rulesetId: string, enabled: boolean): Promise<void> {
  if (!hasDnr()) return;
  try {
    if (enabled) {
      await chrome.declarativeNetRequest.updateEnabledRulesets({
        enableRulesetIds: [rulesetId],
      });
    } else {
      await chrome.declarativeNetRequest.updateEnabledRulesets({
        disableRulesetIds: [rulesetId],
      });
    }
  } catch {
    // ignore in non-extension env
  }
}

export async function setTrackerBlocking(enabled: boolean): Promise<void> {
  await setRulesetEnabled(TRACKERS_RULESET_ID, enabled);
}

export async function setAdBlocking(enabled: boolean): Promise<void> {
  await setRulesetEnabled(ADS_RULESET_ID, enabled);
}

export async function isRulesetEnabled(rulesetId: string): Promise<boolean> {
  if (!hasDnr()) return true;
  try {
    const enabled = await chrome.declarativeNetRequest.getEnabledRulesets();
    return enabled.includes(rulesetId);
  } catch {
    return true;
  }
}

export async function isTrackerBlockingEnabled(): Promise<boolean> {
  return isRulesetEnabled(TRACKERS_RULESET_ID);
}

export async function isAdBlockingEnabled(): Promise<boolean> {
  return isRulesetEnabled(ADS_RULESET_ID);
}

export interface BlockedDomainEntry {
  domain: string;
  type: "tracker" | "ad";
}

export interface BlockedTabInfo {
  count: number;
  trackers: number;
  ads: number;
  domains: BlockedDomainEntry[];
}

export async function getBlockedForTab(tabId: number): Promise<BlockedTabInfo> {
  if (!hasDnr()) return { count: 0, trackers: 0, ads: 0, domains: [] };
  try {
    const res = await chrome.declarativeNetRequest.getMatchedRules({ tabId });
    const infos = (res.rulesMatchedInfo ?? []) as any[];
    let trackers = 0;
    let ads = 0;
    const domainMap = new Map<string, "tracker" | "ad">();
    for (const m of infos) {
      const rulesetId = m?.rule?.rulesetId;
      const isAd = rulesetId === ADS_RULESET_ID;
      if (isAd) ads += 1; else trackers += 1;
      try {
        const rawUrl = m?.request?.url ?? m?.url;
        if (rawUrl) {
          const u = new URL(rawUrl);
          const host = u.hostname.toLowerCase();
          if (!domainMap.has(host)) {
            domainMap.set(host, isAd ? "ad" : "tracker");
          }
        }
      } catch {
        /* noop */
      }
    }
    const domains: BlockedDomainEntry[] = Array.from(domainMap.entries())
      .map(([domain, type]) => ({ domain, type }))
      .sort((a, b) => a.domain.localeCompare(b.domain));
    return { count: infos.length, trackers, ads, domains };
  } catch {
    return { count: 0, trackers: 0, ads: 0, domains: [] };
  }
}

export async function syncBlockingFromStorage(enabled: boolean): Promise<void> {
  await setTrackerBlocking(enabled);
}


export async function syncTrustedSites(sites: string[]): Promise<void> {
  if (!hasDnr()) return;
  try {
    const existing = await chrome.declarativeNetRequest.getDynamicRules();
    const removeIds = existing.map((r: any) => r.id);
    const addRules = sites.map((site, i) => ({
      id: 10000 + i,
      priority: 10,
      action: { type: "allow" },
      condition: {
        initiatorDomains: [site],
        resourceTypes: ["script", "xmlhttprequest", "image", "sub_frame", "ping", "other", "websocket", "font", "media"],
      },
    }));
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: removeIds,
      addRules: addRules as any,
    });
  } catch {
    /* noop */
  }
}
