export interface BadgeResult {
  text: string;
  color: string;
}

export function levelColor(level: string): string {
  switch (level) {
    case "Low Risk": return "#10b981";
    case "Moderate Risk": return "#f59e0b";
    case "High Risk": return "#f97316";
    case "Critical Risk": return "#ef4444";
    default: return "#94a3b8";
  }
}

export function badgeForTab(enabled: boolean, count: number, level: string, score: number): BadgeResult {
  if (!enabled) return { text: "", color: levelColor(level) };
  const color = levelColor(level);
  let text = "";
  if (count > 0) text = count > 99 ? "99+" : String(count);
  else if (score >= 50) text = score >= 80 ? "!" : "H";
  return { text, color };
}
