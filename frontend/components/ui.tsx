"use client";

import { DISCLAIMER } from "@/lib/api";

export function Disclaimer({ compact = false }: { compact?: boolean }) {
  return (
    <p className={`disclaimer ${compact ? "text-xs" : ""}`}>
      {DISCLAIMER}
    </p>
  );
}

export function DemoBanner() {
  return (
    <div className="rounded-xl bg-amber-50 border border-amber-200 text-amber-900 px-3 py-2 text-sm">
      College names and cutoffs currently shown are <strong>DEMO</strong> sample data for development. They are not official CET Cell figures. Import official files from the Admin panel before production use.
    </div>
  );
}

export function ChancePill({ risk }: { risk: string }) {
  const map: Record<string, string> = {
    good: "bg-emerald-100 text-emerald-800",
    moderate: "bg-orange-100 text-orange-800",
    high_risk: "bg-red-100 text-red-800",
  };
  const label: Record<string, string> = {
    good: "🟢 Good",
    moderate: "🟡 Moderate",
    high_risk: "🔴 High Risk",
  };
  return <span className={`px-2 py-1 rounded-full text-sm ${map[risk] || "bg-cap-100"}`}>{label[risk] || risk}</span>;
}
