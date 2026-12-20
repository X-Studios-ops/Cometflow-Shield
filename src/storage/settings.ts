import type { StoredScan } from "@/shared/types";
import { dateKey, recordBlock, recordScan, recordWarned } from "@/tracker/stats";
import type { DailyStats } from "@/tracker/stats";

const KEY_LAST_SCAN = "cometflow:lastScan";
const KEY_SETTINGS = "cometflow:settings";
const KEY_DAILY_STATS = "cometflow:dailyStats";

export interface Settings {
  showDetailedOnOpen: boolean;
  trackerBlockingEnabled: boolean;
  adBlockingEnabled: boolean;
  warnRiskySites: boolean;
  badgeEnabled: boolean;
  formGuardEnabled: boolean;
}

const DEFAULT_SETTINGS: Settings = {
  showDetailedOnOpen: false,
  trackerBlockingEnabled: true,
  adBlockingEnabled: true,
  warnRiskySites: true,
  badgeEnabled: true,
  formGuardEnabled: true,
};

function hasChromeStorage(): boolean {
  return typeof chrome !== "undefined" && !!chrome.storage && !!chrome.storage.local;
}

export async function saveLastScan(scan: StoredScan): Promise<void> {
  if (!hasChromeStorage()) {
    try {
      localStorage.setItem(KEY_LAST_SCAN, JSON.stringify(scan));
    } catch {
      /* noop */
    }
    return;
  }
  await chrome.storage.local.set({ [KEY_LAST_SCAN]: scan });
}

export async function loadLastScan(): Promise<StoredScan | null> {
  if (!hasChromeStorage()) {
    try {
      const raw = localStorage.getItem(KEY_LAST_SCAN);
      return raw ? (JSON.parse(raw) as StoredScan) : null;
    } catch {
      return null;
    }
  }
  const res = await chrome.storage.local.get(KEY_LAST_SCAN);
  return (res[KEY_LAST_SCAN] as StoredScan) ?? null;
}

export async function loadSettings(): Promise<Settings> {
  if (!hasChromeStorage()) {
    try {
      const raw = localStorage.getItem(KEY_SETTINGS);
      return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  }
  const res = await chrome.storage.local.get(KEY_SETTINGS);
  return { ...DEFAULT_SETTINGS, ...(res[KEY_SETTINGS] ?? {}) };
}

export async function saveSettings(s: Settings): Promise<void> {
  if (!hasChromeStorage()) {
    try {
      localStorage.setItem(KEY_SETTINGS, JSON.stringify(s));
    } catch {
      /* noop */
    }
    return;
  }
  await chrome.storage.local.set({ [KEY_SETTINGS]: s });
}

const MAX_DAILY_STATS_DAYS = 30;

export async function loadDailyStats(): Promise<DailyStats[]> {
  if (!hasChromeStorage()) {
    try {
      const raw = localStorage.getItem(KEY_DAILY_STATS);
      return raw ? (JSON.parse(raw) as DailyStats[]) : [];
    } catch {
      return [];
    }
  }
  const res = await chrome.storage.local.get(KEY_DAILY_STATS);
  return (res[KEY_DAILY_STATS] as DailyStats[]) ?? [];
}

export async function saveDailyStats(stats: DailyStats[]): Promise<void> {
  // trim to last N days
  const trimmed = stats.slice(-MAX_DAILY_STATS_DAYS);
  if (!hasChromeStorage()) {
    try {
      localStorage.setItem(KEY_DAILY_STATS, JSON.stringify(trimmed));
    } catch {
      /* noop */
    }
    return;
  }
  await chrome.storage.local.set({ [KEY_SETTINGS]: trimmed });
}

export async function recordTrackerBlockStorage(domain: string, type: "tracker" | "ad" = "tracker"): Promise<void> {
  const stats = await loadDailyStats();
  const next = recordBlock(stats, dateKey(), domain, type);
  await saveDailyStats(next);
}

export async function recordWarnedSiteStorage(): Promise<void> {
  const stats = await loadDailyStats();
  const next = recordWarned(stats, dateKey());
  await saveDailyStats(next);
}

export async function recordSiteScanStorage(level: string): Promise<void> {
  const stats = await loadDailyStats();
  const next = recordScan(stats, dateKey(), level);
  await saveDailyStats(next);
}

export async function loadTrackerBlockingEnabled(): Promise<boolean> {
  const s = await loadSettings();
  return s.trackerBlockingEnabled;
}

export async function saveTrackerBlockingEnabled(enabled: boolean): Promise<void> {
  const s = await loadSettings();
  await saveSettings({ ...s, trackerBlockingEnabled: enabled });
}


export async function loadAdBlockingEnabled(): Promise<boolean> {
  const s = await loadSettings();
  return s.adBlockingEnabled;
}

export async function saveAdBlockingEnabled(enabled: boolean): Promise<void> {
  const s = await loadSettings();
  await saveSettings({ ...s, adBlockingEnabled: enabled });
}

export async function loadWarnRiskySites(): Promise<boolean> {
  const s = await loadSettings();
  return s.warnRiskySites;
}

export async function saveWarnRiskySites(enabled: boolean): Promise<void> {
  const s = await loadSettings();
  await saveSettings({ ...s, warnRiskySites: enabled });
}


export async function loadBadgeEnabled(): Promise<boolean> {
  const s = await loadSettings();
  return s.badgeEnabled;
}

export async function saveBadgeEnabled(enabled: boolean): Promise<void> {
  const s = await loadSettings();
  await saveSettings({ ...s, badgeEnabled: enabled });
}

export async function loadFormGuardEnabled(): Promise<boolean> {
  const s = await loadSettings();
  return s.formGuardEnabled;
}

export async function saveFormGuardEnabled(enabled: boolean): Promise<void> {
  const s = await loadSettings();
  await saveSettings({ ...s, formGuardEnabled: enabled });
}
