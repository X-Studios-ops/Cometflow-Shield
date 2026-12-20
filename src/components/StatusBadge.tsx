import type { RiskLevel } from "@/shared/types";

const COLORS: Record<RiskLevel, string> = {
  "Low Risk": "bg-emerald-50 text-emerald-700 border-emerald-200",
  "Moderate Risk": "bg-amber-50 text-amber-700 border-amber-200",
  "High Risk": "bg-orange-50 text-orange-700 border-orange-200",
  "Critical Risk": "bg-rose-50 text-rose-700 border-rose-200",
  Unknown: "bg-slate-50 text-slate-600 border-slate-200",
};

export function StatusBadge({ level }: { level: RiskLevel }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${COLORS[level]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {level}
    </span>
  );
}
