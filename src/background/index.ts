import { TRACKERS_RULESET_ID, ADS_RULESET_ID } from "@/tracker/dnr";
import { analyzeUrl } from "@/engine";
import { badgeForTab } from "@/badge";
import { loadSettings, saveLastScan } from "@/storage/settings";
import { loadTrustedSites } from "@/storage/trusted";
import { syncTrustedSites } from "@/tracker/dnr";
import { isTrustedHost } from "@/trusted";
import { classifyResourceHosts } from "@/resources";

const KEY_DAILY_STATS = "cometflow:dailyStats";
const KEY_BYPASSED = "cometflow:bypassed";

async function readSettings(): Promise<{ trackerBlockingEnabled: boolean; adBlockingEnabled: boolean; warnRiskySites: boolean }> {
  try {
    const s = await loadSettings();
    return {
      trackerBlockingEnabled: s.trackerBlockingEnabled,
      adBlockingEnabled: s.adBlockingEnabled,
      warnRiskySites: s.warnRiskySites,
    };
  } catch {
    return { trackerBlockingEnabled: true, adBlockingEnabled: true, warnRiskySites: true };
  }
}

async function syncRulesets(): Promise<void> {
  try {
    const s = await readSettings();
    const dnr = chrome.declarativeNetRequest;
    if (s.trackerBlockingEnabled) {
      await dnr.updateEnabledRulesets({ enableRulesetIds: [TRACKERS_RULESET_ID] });
    } else {
      await dnr.updateEnabledRulesets({ disableRulesetIds: [TRACKERS_RULESET_ID] });
    }
    if (s.adBlockingEnabled) {
      await dnr.updateEnabledRulesets({ enableRulesetIds: [ADS_RULESET_ID] });
    } else {
      await dnr.updateEnabledRulesets({ disableRulesetIds: [ADS_RULESET_ID] });
    }
  } catch {
    /* noop */
  }
}

async function recordBlock(domain: string, type: "tracker" | "ad"): Promise<void> {
  try {
    const res = await chrome.storage.local.get(KEY_DAILY_STATS);
    const stats = (res[KEY_DAILY_STATS] as any[]) ?? [];
    const today = new Date();
    const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    let day = stats.find((s: any) => s.date === date);
    if (!day) {
      day = { date, trackersBlocked: 0, adsBlocked: 0, sitesScanned: 0, highRiskSites: 0, warnedSites: 0, blockedDomains: {}, blockedDomainTypes: {} };
      stats.push(day);
    }
    if (type === "ad") day.adsBlocked += 1; else day.trackersBlocked += 1;
    day.blockedDomains[domain] = (day.blockedDomains[domain] ?? 0) + 1;
    day.blockedDomainTypes = day.blockedDomainTypes || {};
    day.blockedDomainTypes[domain] = type;
    await chrome.storage.local.set({ [KEY_DAILY_STATS]: stats.slice(-30) });
  } catch {
    /* noop */
  }
}

function normalizeBypassUrl(url: string): string {
  try {
    const u = new URL(url);
    u.hash = "";
    // remove a single trailing slash for consistency
    let s = u.toString();
    if (s.endsWith("/") && u.pathname !== "/") s = s.slice(0, -1);
    return s;
  } catch {
    return url;
  }
}

async function isBypassed(url: string): Promise<boolean> {
  try {
    const res = await chrome.storage.local.get(KEY_BYPASSED);
    const list = (res[KEY_BYPASSED] as string[]) ?? [];
    const n = normalizeBypassUrl(url);
    return list.some((u) => normalizeBypassUrl(u) === n);
  } catch {
    return false;
  }
}

async function addBypass(url: string): Promise<void> {
  try {
    const res = await chrome.storage.local.get(KEY_BYPASSED);
    const list = (res[KEY_BYPASSED] as string[]) ?? [];
    const n = normalizeBypassUrl(url);
    if (!list.some((u) => normalizeBypassUrl(u) === n)) list.push(n);
    await chrome.storage.local.set({ [KEY_BYPASSED]: list.slice(-200) });
  } catch {
    /* noop */
  }
}

async function maybeWarn(tabId: number, url: string): Promise<void> {
  if (!url || !/^https?:/i.test(url)) return;
  try {
    const s = await readSettings();
    if (!s.warnRiskySites) return;
    if (await isBypassed(url)) return;
    try {
      const trusted = await loadTrustedSites();
      const host = new URL(url).hostname;
      if (isTrustedHost(host, trusted)) return;
    } catch {
      /* noop */
    }
    const report = analyzeUrl(url);
    if (report.score < 50) return; // High or Critical only (50+)
    // record warned site
    try {
      const res = await chrome.storage.local.get(KEY_DAILY_STATS);
      const stats = (res[KEY_DAILY_STATS] as any[]) ?? [];
      const today = new Date();
      const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
      let day = stats.find((d: any) => d.date === date);
      if (!day) {
        day = { date, trackersBlocked: 0, adsBlocked: 0, sitesScanned: 0, highRiskSites: 0, warnedSites: 0, blockedDomains: {}, blockedDomainTypes: {} };
        stats.push(day);
      }
      day.warnedSites += 1;
      await chrome.storage.local.set({ [KEY_DAILY_STATS]: stats.slice(-30) });
    } catch {
      /* noop */
    }
    const warningUrl = chrome.runtime.getURL("warning.html") + "?url=" + encodeURIComponent(url);
    await chrome.tabs.update(tabId, { url: warningUrl });
  } catch {
    /* noop */
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  await syncRulesets();
  const trusted = await loadTrustedSites();
  await syncTrustedSites(trusted);
  try {
    chrome.contextMenus.create({
      id: "check-link",
      title: "Check this link with Cometflow Shield",
      contexts: ["link"],
    });
  } catch {
    /* noop */
  }
});

try {
  chrome.contextMenus.onClicked.addListener((info) => {
    if (info.menuItemId === "check-link" && info.linkUrl) {
      const reportUrl = chrome.runtime.getURL("report.html") + "?url=" + encodeURIComponent(info.linkUrl);
      chrome.tabs.create({ url: reportUrl });
    }
  });
} catch {
  /* noop */
}

chrome.runtime.onStartup?.addListener?.(() => {
  syncRulesets();
});

const dnr = chrome.declarativeNetRequest as any;
if (dnr && dnr.onRuleMatchedDebug) {
  dnr.onRuleMatchedDebug.addListener((info: any) => {
    try {
      const url = new URL(info.request.url);
      const type = info.rule?.rulesetId === ADS_RULESET_ID ? "ad" : "tracker";
      recordBlock(url.hostname.toLowerCase(), type);
    } catch {
      /* noop */
    }
  });
}

// webNavigation: top-level frame only
if (chrome.webNavigation && chrome.webNavigation.onCompleted) {
  chrome.webNavigation.onCompleted.addListener((details: any) => {
    if (details.frameId !== 0) return;
    if (details.url) maybeWarn(details.tabId, details.url);
  });
}



async function updateBadge(tabId: number, url?: string): Promise<void> {
  try {
    const s = await loadSettings();
    if (!s.badgeEnabled) {
      await chrome.action.setBadgeText({ tabId, text: "" });
      return;
    }
    let targetUrl = url;
    if (!targetUrl) {
      targetUrl = undefined;
    }
    if (!targetUrl || !/^https?:/i.test(targetUrl)) {
      await chrome.action.setBadgeText({ tabId, text: "" });
      return;
    }
    const report = analyzeUrl(targetUrl);
    let count = 0;
    try {
      const res = await chrome.declarativeNetRequest.getMatchedRules({ tabId });
      count = (res.rulesMatchedInfo ?? []).length;
    } catch {
      /* noop */
    }
    const badge = badgeForTab(s.badgeEnabled, count, report.level, report.score);
    await chrome.action.setBadgeBackgroundColor({ tabId, color: badge.color });
    await chrome.action.setBadgeText({ tabId, text: badge.text });
  } catch {
    /* noop */
  }
}

// Badge updates
try {
  const tabUrls = new Map<number, string>();
  chrome.webNavigation.onBeforeNavigate?.addListener((details: any) => {
    if (details.frameId === 0) tabUrls.set(details.tabId, details.url);
  });
  chrome.tabs.onActivated.addListener((info) => {
    updateBadge(info.tabId, tabUrls.get(info.tabId));
  });
  chrome.webNavigation.onCompleted.addListener((details: any) => {
    if (details.frameId === 0) updateBadge(details.tabId, details.url);
  });
} catch {
  /* noop */
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "OPEN_REPORT") {
    chrome.tabs.create({ url: chrome.runtime.getURL("report.html") });
    sendResponse({ ok: true });
    return true;
  }
  if (message?.type === "OPEN_WEEKLY") {
    chrome.tabs.create({ url: chrome.runtime.getURL("weekly.html") });
    sendResponse({ ok: true });
    return true;
  }
  if (message?.type === "OPEN_WARNING") {
    chrome.tabs.create({ url: chrome.runtime.getURL("warning.html") + "?url=" + encodeURIComponent(message.url || "") });
    sendResponse({ ok: true });
    return true;
  }
  if (message?.type === "GET_LAST_SCAN") {
    chrome.storage.local.get("cometflow:lastScan", (res) => {
      sendResponse({ scan: res["cometflow:lastScan"] ?? null });
    });
    return true;
  }
  if (message?.type === "SYNC_TRACKER_BLOCKING" || message?.type === "SYNC_BLOCKING") {
    syncRulesets();
    sendResponse({ ok: true });
    return true;
  }
  if (message?.type === "BYPASS_URL") {
    (async () => {
      await addBypass(message.url);
      sendResponse({ ok: true });
    })();
    return true;
  }
  if (message?.type === "IS_LIVE_COUNTING") {
    sendResponse({ live: !!(chrome.declarativeNetRequest as any).onRuleMatchedDebug });
    return true;
  }
  if (message?.type === "RESOURCE_HOSTS") {
    (async () => {
      const counts = classifyResourceHosts(message.pageHost, message.hosts ?? []);
      await chrome.storage.local.set({ "cometflow:lastResourceCounts": counts });
      sendResponse({ ok: true });
    })();
    return true;
  }
  if (message?.type === "PAGE_CHECKS") {
    const tabId = _sender?.tab?.id;
    if (tabId != null) {
      chrome.storage.local.set({
        [`cometflow:pageChecks:${tabId}`]: message.findings ?? [],
        "cometflow:lastPageChecks": message.findings ?? [],
      });
    } else {
      chrome.storage.local.set({ "cometflow:lastPageChecks": message.findings ?? [] });
    }
    sendResponse({ ok: true });
    return true;
  }
  if (message?.type === "GET_PAGE_CHECKS") {
    const tabId = message.tabId;
    const key = tabId != null ? `cometflow:pageChecks:${tabId}` : "cometflow:lastPageChecks";
    chrome.storage.local.get(key, (res) => {
      sendResponse({ findings: res[key] ?? [] });
    });
    return true;
  }
  if (message?.type === "REFRESH_BADGE") {
    updateBadge(message.tabId, message.url);
    sendResponse({ ok: true });
    return true;
  }
  if (message?.type === "SYNC_TRUSTED") {
    (async () => {
      const trusted = await loadTrustedSites();
      await syncTrustedSites(trusted);
      sendResponse({ ok: true });
    })();
    return true;
  }
  return false;
});


try {
  chrome.commands.onCommand.addListener(async (command) => {
    if (command !== "scan-current-tab") return;
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const tab = tabs?.[0];
    if (!tab?.url) return;
    const report = analyzeUrl(tab.url);
    try {
      await saveLastScan({ url: report.url, score: report.score, level: report.level, scannedAt: report.scannedAt, findings: report.findings });
    } catch {
      /* noop */
    }
    if (tab.id != null) updateBadge(tab.id, tab.url);
  });
} catch {
  /* noop */
}
