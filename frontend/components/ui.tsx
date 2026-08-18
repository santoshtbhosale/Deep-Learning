"use client";

import { DISCLAIMER } from "@/lib/api";

export function Disclaimer({ compact = false }: { compact?: boolean }) {
  return <p className={`disclaimer ${compact ? "text-xs" : ""}`}>{DISCLAIMER}</p>;
}

export function DemoBanner() {
  return (
    <div className="rounded-xl bg-amber-50 border border-amber-200 text-amber-900 px-3 py-2 text-sm">
      सध्या दिसणारी कॉलेज नावे आणि Cutoff <strong>DEMO</strong> नमुना माहिती आहे. ही अधिकृत CET Cell आकडेवारी नाही.
    </div>
  );
}

export function ChancePill({ chance, risk }: { chance?: string; risk?: string }) {
  const key = chance || risk || "";
  const map: Record<string, string> = {
    good: "bg-emerald-100 text-emerald-800",
    moderate: "bg-orange-100 text-orange-800",
    high_risk: "bg-red-100 text-red-800",
  };
  const label: Record<string, string> = {
    good: "🟢 प्रवेशाची शक्यता चांगली",
    moderate: "🟡 प्रवेश मिळू शकतो",
    high_risk: "🔴 प्रवेशासाठी अधिक स्पर्धा",
  };
  return (
    <span className={`inline-block px-3 py-1 rounded-full text-sm ${map[key] || "bg-cap-100"}`}>
      {label[key] || "🟡 प्रवेश मिळू शकतो"}
    </span>
  );
}

export function PageTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="space-y-1">
      <h1 className="text-3xl md:text-4xl text-cap-950 leading-tight">{title}</h1>
      {subtitle ? <p className="text-cap-800 text-base md:text-lg">{subtitle}</p> : null}
    </div>
  );
}

export function ErrorText({ children }: { children?: string }) {
  if (!children) return null;
  return <p className="text-red-700 text-base">{children}</p>;
}
