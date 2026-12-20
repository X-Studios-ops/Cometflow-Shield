import { useEffect, useState } from "react";
import { ShieldLogo } from "@/components/ShieldLogo";
import { Card } from "@/components/Card";
import { loadDailyStats } from "@/storage/settings";
import { dateKey, last7Days, aggregateWeekly } from "@/tracker/stats";
import type { WeeklySummary } from "@/tracker/stats";
import { BarChart3, Shield, Globe, AlertTriangle, ArrowLeft } from "lucide-react";

export default function App() {
  const [summary, setSummary] = useState<WeeklySummary | null>(null);

  useEffect(() => {
    (async () => {
      const stats = await loadDailyStats();
      const days = last7Days(stats, dateKey());
      setSummary(aggregateWeekly(days));
    })();
  }, []);

  const openReport = () => {
    window.location.href = chrome?.runtime?.getURL ? chrome.runtime.getURL("report.html") : "report.html";
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <header className="border-b border-slate-100 px-6 py-4 flex items-center gap-3">
        <ShieldLogo size={30} />
        <div>
          <div className="text-lg font-semibold">Cometflow Shield — Weekly Privacy Report</div>
          <div className="text-xs text-slate-500">Last 7 days. Stored locally. No data leaves your browser.</div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-6 space-y-4">
        <button
          onClick={() => window.history.back()}
          className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800"
        >
          <ArrowLeft size={14} /> Back
        </button>

        {summary && (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Card title="Trackers blocked" icon={<BarChart3 size={14} />}>
                <div className="text-2xl font-bold tabular-nums">{summary.trackersBlocked}</div>
                <div className="mt-1 text-[11px] text-slate-400">Last 7 days</div>
              </Card>
              <Card title="Ads blocked" icon={<BarChart3 size={14} />}>
                <div className="text-2xl font-bold tabular-nums">{summary.adsBlocked}</div>
                <div className="mt-1 text-[11px] text-slate-400">Last 7 days</div>
              </Card>
              <Card title="Sites scanned" icon={<Globe size={14} />}>
                <div className="text-2xl font-bold tabular-nums">{summary.sitesScanned}</div>
                <div className="mt-1 text-[11px] text-slate-400">Last 7 days</div>
              </Card>
              <Card title="High-risk warned" icon={<AlertTriangle size={14} />}>
                <div className="text-2xl font-bold tabular-nums">{summary.warnedSites}</div>
                <div className="mt-1 text-[11px] text-slate-400">Last 7 days</div>
              </Card>
            </div>

            <Card title="Day by day" icon={<BarChart3 size={14} />}>
              <ul className="space-y-2">
                {summary.days.map((d) => (
                  <li key={d.date} className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">{d.date}</span>
                    <span className="tabular-nums text-slate-800">
                      {d.trackersBlocked} trackers · {d.adsBlocked} ads · {d.sitesScanned} scanned · {d.warnedSites} warned
                    </span>
                  </li>
                ))}
              </ul>
            </Card>

            <Card title="Top blocked trackers" icon={<Shield size={14} />}>
              {summary.topTrackers.length === 0 ? (
                <p className="text-sm text-slate-500">No trackers blocked in the last 7 days.</p>
              ) : (
                <ul className="space-y-2">
                  {summary.topTrackers.map((t) => (
                    <li key={t.domain} className="flex items-center justify-between text-sm">
                      <span className="text-slate-700">{t.domain}</span>
                      <span className="tabular-nums text-slate-500">{t.count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <button
              onClick={openReport}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Open detailed report
            </button>
          </>
        )}
      </main>
    </div>
  );
}