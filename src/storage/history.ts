import type { RiskLevel } from "@/shared/types";

export interface ScanHistoryEntry {
  url: string;
  level: RiskLevel;
  score: number;
  scannedAt: number;
  trackersBlocked: number;
  adsBlocked: number;
}

const KEY_HISTORY = "cometflow:scanHistory";
const MAX_HISTORY = 50;

function hasChromeStorage(): boolean {
  return typeof chrome !== "undefined" && !!chrome.storage && !!chrome.storage.local;
}

export async function loadScanHistory(): Promise<ScanHistoryEntry[]> {
  if (!hasChromeStorage()) {
    try {
      const raw = localStorage.getItem(KEY_HISTORY);
      return raw ? (JSON.parse(raw) as ScanHistoryEntry[]) : [];
    } catch {
      return [];
    }
  }
  const res = await chrome.storage.local.get(KEY_HISTORY);
  return (res[KEY_HISTORY] as ScanHistoryEntry[]) ?? [];
}

export async function saveScanHistory(entries: ScanHistoryEntry[]): Promise<void> {
  const trimmed = entries.slice(-MAX_HISTORY);
  if (!hasChromeStorage()) {
    try {
      localStorage.setItem(KEY_HISTORY, JSON.stringify(trimmed));
    } catch {
      /* noop */
    }
    return;
  }
  await chrome.storage.local.set({ [KEY_HISTORY]: trimmed });
}

export function appendScanHistory(entries: ScanHistoryEntry[], entry: ScanHistoryEntry): ScanHistoryEntry[] {
  return [...entries, entry].slice(-MAX_HISTORY);
}

export async function clearScanHistory(): Promise<void> {
  if (!hasChromeStorage()) {
    try {
      localStorage.removeItem(KEY_HISTORY);
    } catch {
      /* noop */
    }
    return;
  }
  await chrome.storage.local.remove(KEY_HISTORY);
}

export { MAX_HISTORY };
