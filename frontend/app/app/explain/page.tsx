"use client";

import { useEffect, useState } from "react";
import { api, getAnalysisId } from "@/lib/api";
import { Disclaimer } from "@/components/ui";
import Link from "next/link";

export default function ExplainPage() {
  const [items, setItems] = useState<any[]>([]);
  const [err, setErr] = useState("");
  useEffect(() => {
    const id = getAnalysisId();
    if (!id) return;
    api(`/api/analyses/${id}/recommended`)
      .then((r: any) => setItems(r.items))
      .catch((e) => setErr(e.status === 402 ? "premium" : e.message));
  }, []);
  if (err === "premium") {
    return (
      <div className="card p-8">
        Explain My Ranking is Premium. <Link href="/app/premium">Unlock</Link>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <h1 className="text-3xl">Explain My Ranking</h1>
      {items.map((it) => (
        <div key={it.rank} className="card p-5">
          <h2 className="text-xl">
            {it.explanation?.why_title} — {it.college_name}
          </h2>
          <p className="mt-2">{it.explanation?.narrative}</p>
          <ul className="mt-3 grid sm:grid-cols-2 gap-1 text-sm">
            <li>Branch Match: {it.explanation?.branch_match}%</li>
            <li>College Preference: {it.explanation?.college_preference}%</li>
            <li>Historical Cutoff Fit: {it.explanation?.historical_cutoff_fit}%</li>
            <li>CAP Movement Trend: {it.explanation?.cap_movement_trend}%</li>
            <li>Location Preference: {it.explanation?.location_preference}%</li>
            <li>Admission Probability: {it.explanation?.admission_probability}%</li>
            <li>Overall Score: {it.explanation?.overall_score} / 100</li>
          </ul>
        </div>
      ))}
      <Disclaimer />
    </div>
  );
}
