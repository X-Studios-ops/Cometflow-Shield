import { useEffect, useState } from "react";
import { ShieldLogo } from "@/components/ShieldLogo";
import { Card } from "@/components/Card";
import { loadSettings, saveSettings, loadDailyStats } from "@/storage/settings";
import { loadTrustedSites as loadTrustedHelper } from "@/storage/trusted";
import { saveTrustedSites as saveTrustedHelper } from "@/storage/trusted";
import { loadScanHistory, clearScanHistory } from "@/storage/history";
import { addTrusted, removeTrusted } from "@/trusted";
import { TRACKER_DOMAINS, AD_DOMAINS } from "@/tracker/blocklist";
import { Settings, Shield, Trash2, Download, Plus, X } from "lucide-react";
import type { Settings as SettingsType } from "@/storage/settings";
import type { ScanHistoryEntry } from "@/storage/history";

export default function App() {
  const [settings, setSettings] = useState<SettingsType | null>(null);
  const [trusted, setTrusted] = useState<string[]>([]);
  const [history, setHistory] = useState<ScanHistoryEntry[]>([]);
  const [newDomain, setNewDomain] = useState("");
  const [currentHost, setCurrentHost] = useState("");
  const [trackerCount, setTrackerCount] = useState(TRACKER_DOMAINS.filter((t) => t.kind === "tracker").length);
  const [adCount, setAdCount] = useState(AD_DOMAINS.length);

  useEffect(() => {
    (async () => {
      const s = await loadSettings();
      setSettings(s);
      const t = await loadTrustedHelper();
      setTrusted(t);
      const h = await loadScanHistory();
      setHistory(h);
      try {
        const tr = await fetch(chrome.runtime.getURL("rules/trackers.json"));
        const tj = await tr.json();
        if (Array.isArray(tj.rules)) setTrackerCount(tj.rules.length);
        const ad = await fetch(chrome.runtime.getURL("rules/ads.json"));
        const aj = await ad.json();
        if (Array.isArray(aj.rules)) setAdCount(aj.rules.length);
      } catch {
        /* keep fallback counts */
      }
      try {
        const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
        const u = tabs?.[0]?.url;
        if (u) setCurrentHost(new URL(u).hostname);
      } catch {
        /* noop */
      }
    })();
  }, []);

  const updateSetting = async (patch: Partial<SettingsType>) => {
    if (!settings) return;
    const next = { ...settings, ...patch };
    setSettings(next);
    await saveSettings(next);
    try {
      chrome.runtime.sendMessage({ type: "SYNC_BLOCKING" });
      chrome.runtime.sendMessage({ type: "REFRESH_BADGE", tabId: undefined, url: undefined });
    } catch {
      /* noop */
    }
  };

  const addTrustedDomain = async (domain: string) => {
    const next = addTrusted(trusted, domain);
    setTrusted(next);
    await saveTrustedHelper(next);
    try {
      chrome.runtime.sendMessage({ type: "SYNC_TRUSTED" });
    } catch {
      /* noop */
    }
  };

  const removeTrustedDomain = async (domain: string) => {
    const next = removeTrusted(trusted, domain);
    setTrusted(next);
    await saveTrustedHelper(next);
    try {
      chrome.runtime.sendMessage({ type: "SYNC_TRUSTED" });
    } catch {
      /* noop */
    }
  };

  const addCurrentSite = async () => {
    if (currentHost) await addTrustedDomain(currentHost);
  };

  const clearHistory = async () => {
    if (!window.confirm("Clear all scan history?")) return;
    await clearScanHistory();
    setHistory([]);
  };

  const rescan = (url: string) => {
    const reportUrl = chrome.runtime.getURL("report.html") + "?url=" + encodeURIComponent(url);
    chrome.tabs.create({ url: reportUrl });
  };

  const exportData = async () => {
    const data = {
      settings: await loadSettings(),
      trustedSites: await loadTrustedHelper(),
      dailyStats: await loadDailyStats(),
      scanHistory: await loadScanHistory(),
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "cometflow-shield-data.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const resetAll = async () => {
    if (!window.confirm("Reset all data? This clears settings, trusted sites, stats and history.")) return;
    try {
      await chrome.storage.local.clear();
    } catch {
      /* noop */
    }
    const s = await loadSettings();
    setSettings(s);
    setTrusted([]);
    setHistory([]);
    try {
      chrome.runtime.sendMessage({ type: "SYNC_BLOCKING" });
      chrome.runtime.sendMessage({ type: "SYNC_TRUSTED" });
    } catch {
      /* noop */
    }
  };


  if (!settings) {
    return <div className="min-h-screen bg-white text-slate-900 flex items-center justify-center">Loading…</div>;
  }

  const Toggle = ({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) => (
    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
      <span className="text-sm text-slate-700">{label}</span>
      <button
        onClick={() => onChange(!value)}
        className={`rounded-full px-3 py-1 text-xs font-medium ${value ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-600"}`}
      >
        {value ? "On" : "Off"}
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <header className="border-b border-slate-100 px-6 py-4 flex items-center gap-3">
        <ShieldLogo size={30} />
        <div>
          <div className="text-lg font-semibold">Cometflow Shield — Options</div>
          <div className="text-xs text-slate-500">All settings stay on this device.</div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-6 space-y-4">
        <Card title="Protection" icon={<Shield size={14} />}>
          <div className="space-y-2">
            <Toggle label={`Block trackers (${trackerCount} domains)`} value={settings.trackerBlockingEnabled} onChange={(v) => updateSetting({ trackerBlockingEnabled: v })} />
            <Toggle label={`Block ads (${adCount} domains)`} value={settings.adBlockingEnabled} onChange={(v) => updateSetting({ adBlockingEnabled: v })} />
            <Toggle label="Warn me about risky sites" value={settings.warnRiskySites} onChange={(v) => updateSetting({ warnRiskySites: v })} />
            <Toggle label="Toolbar badge" value={settings.badgeEnabled} onChange={(v) => updateSetting({ badgeEnabled: v })} />
            <Toggle label="Page checks" value={settings.showDetailedOnOpen} onChange={(v) => updateSetting({ showDetailedOnOpen: v })} />
            <Toggle label="Form guard" value={settings.formGuardEnabled} onChange={(v) => updateSetting({ formGuardEnabled: v })} />
          </div>
        </Card>

        <Card title="Trusted sites" icon={<Shield size={14} />}>
          <div className="flex gap-2">
            <input
              value={newDomain}
              onChange={(e) => setNewDomain(e.target.value)}
              placeholder="example.com"
              className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
            />
            <button
              onClick={() => { addTrustedDomain(newDomain); setNewDomain(""); }}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              <Plus size={16} />
            </button>
          </div>
          {currentHost && (
            <button
              onClick={addCurrentSite}
              className="mt-2 text-xs font-medium text-slate-900 underline"
            >
              Trust current site ({currentHost})
            </button>
          )}
          <ul className="mt-3 space-y-2">
            {trusted.length === 0 && <li className="text-xs text-slate-400">No trusted sites yet.</li>}
            {trusted.map((d) => (
              <li key={d} className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2 text-sm">
                <span>{d}</span>
                <button onClick={() => removeTrustedDomain(d)} className="text-slate-400 hover:text-rose-600">
                  <X size={14} />
                </button>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Recent scans" icon={<Settings size={14} />}>
          <div className="mb-2 text-xs text-slate-400">Last {history.length} of 50. Stays on this device.</div>
          <ul className="space-y-2">
            {history.length === 0 && <li className="text-xs text-slate-400">No scans yet.</li>}
            {history.slice().reverse().map((h, i) => (
              <li key={i} className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2 text-sm">
                <div className="min-w-0">
                  <div className="truncate font-medium text-slate-800">{h.url}</div>
                  <div className="text-[11px] text-slate-400">
                    {new Date(h.scannedAt).toLocaleString()} · {h.trackersBlocked} trackers · {h.adsBlocked} ads
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold tabular-nums">{h.score}</span>
                  <button onClick={() => rescan(h.url)} className="text-xs text-slate-900 underline">Rescan</button>
                </div>
              </li>
            ))}
          </ul>
          <button
            onClick={clearHistory}
            className="mt-3 flex items-center gap-1 text-xs text-rose-600 hover:text-rose-700"
          >
            <Trash2 size={12} /> Clear history
          </button>
        </Card>

        <Card title="Privacy data" icon={<Download size={14} />}>
          <div className="flex gap-2">
            <button
              onClick={exportData}
              className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download size={12} /> Export my data
            </button>
            <button
              onClick={resetAll}
              className="flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 hover:bg-rose-100"
            >
              <Trash2 size={12} /> Reset all data
            </button>
          </div>
          <p className="mt-2 text-[11px] text-slate-400">
            Export downloads a local JSON file. Reset clears storage and restores defaults. Nothing is sent anywhere.
          </p>
        </Card>
      </main>
    </div>
  );
}