import { useEffect, useState } from "react";
import { ShieldLogo } from "@/components/ShieldLogo";
import { StatusBadge } from "@/components/StatusBadge";
import { Card } from "@/components/Card";
import { analyzeUrl } from "@/engine";
import { scoreRisk } from "@/engine/risk-scorer";
import { summarizeReport, connectionSummary } from "@/engine/explainability";
import type { AnalysisReport } from "@/shared/types";
import { loadLastScan } from "@/storage/settings";
import { Search, Shield, Globe, Lock, AlertTriangle, FileText } from "lucide-react";

export default function App() {
  const [url, setUrl] = useState("");
  const [report, setReport] = useState<AnalysisReport | null>(null);
  const [scanning, setScanning] = useState(false);
  const [resourceCounts, setResourceCounts] = useState<{ thirdParty: number; sameSite: number } | null>(null);

  const buildReport = async (raw: string) => {
    const base = analyzeUrl(raw);
    if (!base.valid) return base;
    let findings = [...base.findings];
    let knownMal = base.findings.some((f) => f.id === "THREAT-KNOWN-001");
    try {
      const last = await (await import("@/storage/settings")).loadLastScan();
      if (last && last.url === base.url) {
        const pc = await chrome.storage.local.get("cometflow:lastPageChecks");
        const pageFindings = (pc["cometflow:lastPageChecks"] as any[]) ?? [];
        if (Array.isArray(pageFindings) && pageFindings.length) {
          findings = findings.concat(pageFindings);
        }
        const rc = await chrome.storage.local.get("cometflow:lastResourceCounts");
        if (rc["cometflow:lastResourceCounts"]) setResourceCounts(rc["cometflow:lastResourceCounts"]);
      }
    } catch {
      /* noop */
    }
    const { score, level } = scoreRisk(findings, knownMal);
    return { ...base, findings, score, level };
  };

  useEffect(() => {
    (async () => {
      const params = new URLSearchParams(window.location.search);
      const q = params.get("url");
      if (q) {
        const r = await buildReport(q);
        setReport(r);
        setUrl(q);
        return;
      }
      const last = await loadLastScan();
      if (last) {
        const r = await buildReport(last.url);
        setReport(r);
        setUrl(last.url);
      }
    })();
  }, []);

  const scan = async () => {
    if (!url.trim()) return;
    setScanning(true);
    const r = await buildReport(url.trim());
    setReport(r);
    setScanning(false);
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <header className="border-b border-slate-100 px-6 py-4 flex items-center gap-3">
        <ShieldLogo size={30} />
        <div>
          <div className="text-lg font-semibold">Cometflow Shield — Detailed Report</div>
          <div className="text-xs text-slate-500">Private, local analysis. No data leaves your browser.</div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-6 space-y-4">
        <Card title="Analyze a URL" icon={<Search size={14} />}>
          <div className="flex gap-2">
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com"
              className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
            />
            <button
              onClick={scan}
              disabled={scanning}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {scanning ? "Scanning…" : "Scan"}
            </button>
          </div>
        </Card>

        {report && (
          <>
            <Card title="Overall risk" icon={<Shield size={14} />}>
              <div className="flex items-center justify-between">
                <div className="text-4xl font-bold tabular-nums">{report.score}</div>
                <StatusBadge level={report.level} />
              </div>
              <div className="mt-2 text-xs text-slate-500">{summarizeReport(report)}</div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-slate-900" style={{ width: `${report.score}%` }} />
              </div>
            </Card>

            <Card title="URL analysis" icon={<Globe size={14} />}>
              <dl className="space-y-1 text-sm">
                <Row label="URL" value={report.url} />
                <Row label="Protocol" value={report.parts?.protocol ?? "—"} />
                <Row label="Hostname" value={report.parts?.hostname ?? "—"} />
                <Row label="Registrable domain" value={report.parts?.registrableDomain ?? "—"} />
                <Row label="Subdomain" value={report.parts?.subdomain || "(none)"} />
                <Row label="Port" value={report.parts?.port || "default"} />
                <Row label="Length" value={String(report.parts?.length ?? 0)} />
              </dl>
            </Card>

            {resourceCounts && (
              <Card title="Page resources" icon={<Globe size={14} />}>
                <p className="text-sm text-slate-600">
                  {resourceCounts.thirdParty} third-party and {resourceCounts.sameSite} same-site subresources (informational, does not affect score).
                </p>
              </Card>
            )}

            <Card title="Connection security" icon={<Lock size={14} />}>
              <p className="text-sm text-slate-600">{connectionSummary(report.isHttps)}</p>
              <p className="mt-1 text-xs text-slate-400">
                HTTPS encrypts traffic but does not verify legitimacy.
              </p>
            </Card>

            <Card title="Detected warnings" icon={<AlertTriangle size={14} />}>
              {report.findings.length === 0 ? (
                <p className="text-sm text-slate-500">No suspicious signals detected by local rules.</p>
              ) : (
                <ul className="space-y-3">
                  {report.findings.map((f) => (
                    <li key={f.id} className="rounded-xl border border-slate-100 p-3">
                      <div className="flex items-center justify-between">
                        <div className="text-sm font-semibold text-slate-800">{f.title}</div>
                        <span className="text-[10px] uppercase tracking-wide text-slate-400">{f.severity}</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">{f.explanation}</p>
                      <p className="mt-1 text-[11px] text-slate-400">Evidence: {f.evidence}</p>
                      <p className="text-[11px] text-slate-400">Confidence: {Math.round(f.confidence * 100)}%</p>
                      <p className="text-[10px] text-slate-300 mt-1">Rule ID: {f.id}</p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card title="Evidence & explanation" icon={<FileText size={14} />}>
              <p className="text-sm text-slate-600">
                Each finding above includes a rule ID, severity, explanation, evidence and confidence. Scores are
                deterministic sums of weighted findings, capped at 100. No probability of fraud is implied.
              </p>
              <p className="mt-2 text-xs text-slate-400">
                Scanned at {new Date(report.scannedAt).toLocaleString()}. Domain age/reputation is not assessed
                (unknown).
              </p>
            </Card>
          </>
        )}
      </main>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-slate-50 py-1 last:border-0">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-right font-medium text-slate-800 break-all">{value}</dd>
    </div>
  );
}