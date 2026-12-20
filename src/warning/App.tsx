import { useEffect, useState } from "react";
import { ShieldLogo } from "@/components/ShieldLogo";
import { StatusBadge } from "@/components/StatusBadge";
import { Card } from "@/components/Card";
import { analyzeUrl } from "@/engine";
import type { AnalysisReport } from "@/shared/types";
import { AlertTriangle, ArrowLeft, ExternalLink } from "lucide-react";

export default function App() {
  const [url, setUrl] = useState<string>("");
  const [report, setReport] = useState<AnalysisReport | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const u = params.get("url") || "";
    setUrl(u);
    if (u) {
      try {
        setReport(analyzeUrl(u));
      } catch {
        /* noop */
      }
    }
  }, []);

  const goBack = () => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      try {
        chrome.tabs.getCurrent?.((t) => {
          if (t?.id != null) chrome.tabs.remove(t.id);
        });
      } catch {
        window.close();
      }
    }
  };

  const continueAnyway = async () => {
    if (!url) return;
    const ok = window.confirm("This site was flagged as risky. Continue anyway?");
    if (!ok) return;
    try {
      await chrome.runtime.sendMessage({ type: "BYPASS_URL", url });
    } catch {
      /* noop */
    }
    window.location.href = url;
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 flex items-center justify-center p-6">
      <div className="w-full max-w-lg space-y-4">
        <div className="flex items-center gap-3">
          <ShieldLogo size={32} />
          <div>
            <div className="text-xl font-semibold">Cometflow Shield Warning</div>
            <div className="text-xs text-slate-500">This site may be risky. Review before continuing.</div>
          </div>
        </div>

        <Card title="Site" icon={<AlertTriangle size={14} />}>
          <div className="break-all text-sm text-slate-700">{url || "Unknown"}</div>
          {report && (
            <div className="mt-3 flex items-center justify-between">
              <div className="text-3xl font-bold tabular-nums">{report.score}</div>
              <StatusBadge level={report.level} />
            </div>
          )}
        </Card>

        {report && report.findings.length > 0 && (
          <Card title="Top findings" icon={<AlertTriangle size={14} />}>
            <ul className="space-y-3">
              {report.findings.slice(0, 5).map((f) => (
                <li key={f.id} className="rounded-xl border border-slate-100 p-3">
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-semibold text-slate-800">{f.title}</div>
                    <span className="text-[10px] uppercase tracking-wide text-slate-400">{f.severity}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{f.explanation}</p>
                  <p className="mt-1 text-[11px] text-slate-400">Evidence: {f.evidence}</p>
                </li>
              ))}
            </ul>
          </Card>
        )}

        <button
          onClick={goBack}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-soft transition hover:bg-slate-800"
        >
          <ArrowLeft size={16} />
          Go back to safety
        </button>

        <button
          onClick={continueAnyway}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
        >
          <ExternalLink size={14} />
          Continue anyway
        </button>
      </div>
    </div>
  );
}