import { useEffect, useState } from "react";
import { ShieldLogo } from "@/components/ShieldLogo";
import { StatusBadge } from "@/components/StatusBadge";
import { Card } from "@/components/Card";
import { analyzeUrl } from "@/engine";
import type { AnalysisReport } from "@/shared/types";
import {
  saveLastScan,
  recordSiteScanStorage,
  loadTrackerBlockingEnabled,
  saveTrackerBlockingEnabled,
  loadAdBlockingEnabled,
  saveAdBlockingEnabled,
  loadWarnRiskySites,
  saveWarnRiskySites,
  loadBadgeEnabled,
  saveBadgeEnabled,
} from "@/storage/settings";
import { getBlockedForTab, setTrackerBlocking, setAdBlocking } from "@/tracker/dnr";
import { loadTrustedSites } from "@/storage/trusted";
import { isTrustedHost, addTrusted } from "@/trusted";
import { saveTrustedSites } from "@/storage/trusted";
import { appendScanHistory, saveScanHistory, loadScanHistory } from "@/storage/history";
import {
  Activity,
  Globe,
  Lock,
  Search,
  Settings,
  ShieldCheck,
  Database,
  AlertTriangle,
  ExternalLink,
  Shield,
  ToggleLeft,
  ToggleRight,
  BarChart3,
  Info,
} from "lucide-react";

const VERSION = "1.0.0";

export default function App() {
  const [url, setUrl] = useState<string>("");
  const [tabId, setTabId] = useState<number | null>(null);
  const [report, setReport] = useState<AnalysisReport | null>(null);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [blockedTrackers, setBlockedTrackers] = useState<number>(0);
  const [blockedAds, setBlockedAds] = useState<number>(0);
  const [blockedDomains, setBlockedDomains] = useState<{ domain: string; type: "tracker" | "ad" }[]>([]);
  const [trackerEnabled, setTrackerEnabled] = useState<boolean>(true);
  const [adEnabled, setAdEnabled] = useState<boolean>(true);
  const [warnEnabled, setWarnEnabled] = useState<boolean>(true);
  const [badgeEnabled, setBadgeEnabled] = useState<boolean>(true);
  const [liveCounting, setLiveCounting] = useState<boolean>(true);
  const [pageCheckCount, setPageCheckCount] = useState<number>(0);
  const [resourceCounts, setResourceCounts] = useState<{ thirdParty: number; sameSite: number } | null>(null);
  const [isTrusted, setIsTrusted] = useState<boolean>(false);

  const refreshBlocked = async (id: number | null) => {
    if (id == null) return;
    const info = await getBlockedForTab(id);
    setBlockedTrackers(info.trackers);
    setBlockedAds(info.ads);
    setBlockedDomains(info.domains);
  };

  useEffect(() => {
    (async () => {
      try {
        const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
        const t = tabs?.[0];
        if (t?.url) setUrl(t.url);
        if (t?.id != null) {
          setTabId(t.id);
          await refreshBlocked(t.id);
          try {
            const res = await chrome.runtime.sendMessage({ type: "GET_PAGE_CHECKS", tabId: t.id });
            setPageCheckCount(Array.isArray(res?.findings) ? res.findings.length : 0);
          } catch {
            /* noop */
          }
          try {
            const res = await chrome.storage.local.get("cometflow:lastResourceCounts");
            if (res["cometflow:lastResourceCounts"]) setResourceCounts(res["cometflow:lastResourceCounts"]);
          } catch {
            /* noop */
          }
          try {
            const trusted = await loadTrustedSites();
            if (t.url) setIsTrusted(isTrustedHost(new URL(t.url).hostname, trusted));
          } catch {
            setIsTrusted(false);
          }
        }
      } catch {
        // fallback for non-extension env
      }
      const te = await loadTrackerBlockingEnabled();
      const ae = await loadAdBlockingEnabled();
      const we = await loadWarnRiskySites();
      const be = await loadBadgeEnabled();
      setTrackerEnabled(te);
      setAdEnabled(ae);
      setWarnEnabled(we);
      setBadgeEnabled(be);
      try {
        const res = await chrome.runtime.sendMessage({ type: "IS_LIVE_COUNTING" });
        setLiveCounting(!!res?.live);
      } catch {
        setLiveCounting(false);
      }
    })();
  }, []);

  const scan = async () => {
    setScanning(true);
    setError(null);
    try {
      if (!/^https?:/i.test(url)) {
        setError("This page is not supported by Cometflow Shield.");
        setReport(null);
        return;
      }
      const r = analyzeUrl(url);
      if (!r.valid) {
        setError(r.error || "This page is not supported by Cometflow Shield.");
        setReport(null);
        return;
      }
      setReport(r);
      await saveLastScan({
        url: r.url,
        score: r.score,
        level: r.level,
        scannedAt: r.scannedAt,
        findings: r.findings,
      });
      await recordSiteScanStorage(r.level);
      try {
        const hist = await loadScanHistory();
        const next = appendScanHistory(hist, {
          url: r.url,
          level: r.level,
          score: r.score,
          scannedAt: r.scannedAt,
          trackersBlocked: blockedTrackers,
          adsBlocked: blockedAds,
        });
        await saveScanHistory(next);
      } catch {
        /* noop */
      }
      try { await chrome.runtime.sendMessage({ type: "REFRESH_BADGE", tabId, url: r.url }); } catch { /* noop */ }
    } catch (e) {
      setError(String(e));
    } finally {
      setScanning(false);
    }
  };

  const openReport = () => {
    chrome.runtime.sendMessage({ type: "OPEN_REPORT" });
  };

  const openWeekly = () => {
    chrome.runtime.sendMessage({ type: "OPEN_WEEKLY" });
  };

  const openSettings = () => {
    chrome.runtime.openOptionsPage?.();
  };

  const toggleTracker = async () => {
    const next = !trackerEnabled;
    setTrackerEnabled(next);
    await saveTrackerBlockingEnabled(next);
    await setTrackerBlocking(next);
    try { await chrome.runtime.sendMessage({ type: "SYNC_BLOCKING" }); } catch { /* noop */ }
    await refreshBlocked(tabId);
  };

  const toggleAds = async () => {
    const next = !adEnabled;
    setAdEnabled(next);
    await saveAdBlockingEnabled(next);
    await setAdBlocking(next);
    try { await chrome.runtime.sendMessage({ type: "SYNC_BLOCKING" }); } catch { /* noop */ }
    await refreshBlocked(tabId);
  };

  const toggleWarn = async () => {
    const next = !warnEnabled;
    setWarnEnabled(next);
    await saveWarnRiskySites(next);
    try { await chrome.runtime.sendMessage({ type: "SYNC_BLOCKING" }); } catch { /* noop */ }
  };

  const toggleBadge = async () => {
    const next = !badgeEnabled;
    setBadgeEnabled(next);
    await saveBadgeEnabled(next);
    try {
      chrome.runtime.sendMessage({ type: "REFRESH_BADGE", tabId, url });
    } catch {
      /* noop */
    }
  };

  const trustCurrentSite = async () => {
    if (!url) return;
    try {
      const host = new URL(url).hostname;
      const sites = await loadTrustedSites();
      const next = addTrusted(sites, host);
      await saveTrustedSites(next);
      setIsTrusted(true);
      try { await chrome.runtime.sendMessage({ type: "SYNC_TRUSTED" }); } catch { /* noop */ }
      try { await chrome.runtime.sendMessage({ type: "SYNC_BLOCKING" }); } catch { /* noop */ }
    } catch {
      /* noop */
    }
  };

  const totalBlocked = blockedTrackers + blockedAds;

  return (
    <div className="w-[380px] min-h-[520px] bg-white text-slate-900">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <ShieldLogo size={26} />
          <div>
            <div className="text-sm font-semibold leading-tight">Cometflow Shield</div>
            <div className="text-[11px] text-slate-500 leading-tight">Browse confidently. Stay protected.</div>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={openWeekly}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            aria-label="Weekly report"
            title="Weekly privacy report"
          >
            <BarChart3 size={18} />
          </button>
          <button
            onClick={openSettings}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            aria-label="Settings"
          >
            <Settings size={18} />
          </button>
        </div>
      </div>

      {/* Main */}
      <div className="space-y-3 p-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
          <div className="text-[11px] uppercase tracking-wide text-slate-400">Current website</div>
          <div className="mt-0.5 truncate text-sm font-medium text-slate-800">{url || "No active tab"}</div>
        </div>

        {/* Protection status at a glance */}
        <Card title="Protection status" icon={<Shield size={14} />}>
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span>Blocked: <span className="font-semibold text-slate-900">{totalBlocked}</span></span>
            <span>Trackers: <span className="font-semibold text-slate-900">{blockedTrackers}</span></span>
            <span>Ads: <span className="font-semibold text-slate-900">{blockedAds}</span></span>
          </div>
          <div className="mt-2 text-xs text-slate-600">
            Risk:{" "}
            {report ? (
              <span className="font-semibold text-slate-900">{report.score} · {report.level}</span>
            ) : (
              <span className="text-slate-400">not scanned</span>
            )}
          </div>
          {isTrusted && (
            <div className="mt-2 text-xs font-medium text-emerald-700">Trusted site</div>
          )}
          {!isTrusted && url && (
            <button onClick={trustCurrentSite} className="mt-2 text-xs font-medium text-slate-900 underline">
              Trust this site
            </button>
          )}
        </Card>

        {!liveCounting && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-700">
            <Info size={14} className="mt-0.5 shrink-0" />
            <span>Live block counting may be limited in installed builds. Per-page counts use available browser data.</span>
          </div>
        )}

        <button
          onClick={scan}
          disabled={scanning || !url}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-soft transition hover:bg-slate-800 disabled:opacity-50"
        >
          <Search size={16} />
          {scanning ? "Scanning…" : "Scan Website"}
        </button>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{error}</div>
        )}

        {report && (
          <>
            <Card title="Risk score" icon={<ShieldCheck size={16} />}>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold tabular-nums">{report.score}</div>
                <StatusBadge level={report.level} />
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-slate-900 transition-all"
                  style={{ width: `${report.score}%` }}
                />
              </div>
              <div className="mt-2 text-[11px] text-slate-500">
                0–19 Low · 20–49 Moderate · 50–79 High · 80–100 Critical
              </div>
            </Card>

            <div className="grid grid-cols-2 gap-3">
              <Card title="Domain Analysis" icon={<Globe size={14} />}>
                <div className="text-xs text-slate-600">
                  {report.parts ? report.parts.registrableDomain : "—"}
                </div>
                <div className="mt-1 text-[11px] text-slate-400">
                  {report.findings.filter((f) => f.id.startsWith("DOM") || f.id.startsWith("IMP")).length} signal(s)
                </div>
              </Card>
              <Card title="Connection Security" icon={<Lock size={14} />}>
                <div className="text-xs text-slate-600">{report.isHttps ? "HTTPS" : "HTTP"}</div>
                <div className="mt-1 text-[11px] text-slate-400">
                  {report.isHttps ? "Encrypted in transit" : "Not encrypted"}
                </div>
              </Card>
              <Card title="Page Safety" icon={<Activity size={14} />}>
                <div className="text-xs text-slate-600">
                  {report.findings.length} finding(s)
                </div>
                <div className="mt-1 text-[11px] text-slate-400">
                  Deterministic local rules
                </div>
              </Card>
              <Card title="Threat Intelligence" icon={<Database size={14} />}>
                <div className="text-xs text-slate-600">
                  {report.findings.some((f) => f.id === "THREAT-KNOWN-001") ? "Known malicious" : "No known match"}
                </div>
                <div className="mt-1 text-[11px] text-slate-400">Local blocklist only</div>
              </Card>
            </div>

            {report.findings.length > 0 && (
              <Card title="Detected warnings" icon={<AlertTriangle size={14} />}>
                <ul className="space-y-2">
                  {report.findings.slice(0, 5).map((f) => (
                    <li key={f.id} className="text-xs">
                      <div className="font-medium text-slate-800">{f.title}</div>
                      <div className="text-slate-500">{f.explanation}</div>
                    </li>
                  ))}
                </ul>
                {report.findings.length > 5 && (
                  <button onClick={openReport} className="mt-2 text-xs font-medium text-slate-900 underline">
                    View all in report
                  </button>
                )}
              </Card>
            )}

            <button
              onClick={openReport}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <ExternalLink size={14} />
              Open detailed report
            </button>
          </>
        )}

        {!report && !scanning && url && !/^https?:/i.test(url) && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-center text-xs text-amber-700">
            This page is not supported by Cometflow Shield (only http/https pages can be scanned).
          </div>
        )}

        {!report && !scanning && (!url || /^https?:/i.test(url)) && (
          <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
            Click "Scan Website" to analyze the current page locally.
          </div>
        )}

        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
          <span>Page checks: <span className="font-semibold text-slate-900">{pageCheckCount}</span> issue(s)</span>
          <button onClick={openReport} className="font-medium text-slate-900 underline">Report</button>
        </div>
        {resourceCounts && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
            Resources: <span className="font-semibold text-slate-900">{resourceCounts.thirdParty}</span> third-party · <span className="font-semibold text-slate-900">{resourceCounts.sameSite}</span> same-site
          </div>
        )}

        {blockedDomains.length > 0 && (
          <Card title="Blocked on this page" icon={<Shield size={14} />}>
            <ul className="space-y-1">
              {blockedDomains.slice(0, 8).map((d) => (
                <li key={d.domain} className="flex items-center justify-between text-xs text-slate-600">
                  <span>{d.domain}</span>
                  <span className="text-[10px] uppercase text-slate-400">{d.type}</span>
                </li>
              ))}
            </ul>
            {blockedDomains.length > 8 && (
              <div className="mt-1 text-[11px] text-slate-400">+{blockedDomains.length - 8} more</div>
            )}
          </Card>
        )}
      </div>

      {/* Footer */}
      <div className="border-t border-slate-100 px-4 py-2.5 text-[10px] text-slate-400 space-y-2">
        <div className="flex items-center justify-between">
          <button
            onClick={toggleTracker}
            className="flex items-center gap-1 text-slate-500 hover:text-slate-800"
            aria-label="Toggle tracker blocking"
          >
            {trackerEnabled ? <ToggleRight size={16} className="text-emerald-600" /> : <ToggleLeft size={16} />}
            <span>Trackers {trackerEnabled ? "on" : "off"}</span>
          </button>
          <button
            onClick={toggleAds}
            className="flex items-center gap-1 text-slate-500 hover:text-slate-800"
            aria-label="Toggle ad blocking"
          >
            {adEnabled ? <ToggleRight size={16} className="text-emerald-600" /> : <ToggleLeft size={16} />}
            <span>Ads {adEnabled ? "on" : "off"}</span>
          </button>
        </div>
        <div className="flex items-center justify-between">
          <button
            onClick={toggleWarn}
            className="flex items-center gap-1 text-slate-500 hover:text-slate-800"
            aria-label="Toggle risky site warnings"
          >
            {warnEnabled ? <ToggleRight size={16} className="text-emerald-600" /> : <ToggleLeft size={16} />}
            <span>Warnings {warnEnabled ? "on" : "off"}</span>
          </button>
          <button
            onClick={toggleBadge}
            className="flex items-center gap-1 text-slate-500 hover:text-slate-800"
            aria-label="Toggle toolbar badge"
          >
            {badgeEnabled ? <ToggleRight size={16} className="text-emerald-600" /> : <ToggleLeft size={16} />}
            <span>Badge {badgeEnabled ? "on" : "off"}</span>
          </button>
          <span>v{VERSION} · Privacy-first</span>
        </div>
      </div>
    </div>
  );
}