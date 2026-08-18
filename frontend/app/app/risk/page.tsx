"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, getAnalysisId } from "@/lib/api";
import { Disclaimer } from "@/components/ui";

export default function RiskPage() {
  const [data, setData] = useState<any>(null);
  useEffect(() => {
    const id = getAnalysisId();
    if (!id) return;
    api(`/api/analyses/${id}/risk`).then(setData);
  }, []);
  return (
    <div className="space-y-4 max-w-xl">
      <h1 className="text-3xl">Option Form Risk Score</h1>
      <div className="card p-8 text-center">
        <div className="text-6xl">{data?.risk_score ?? "—"} / 100</div>
        <div className="text-2xl mt-2">{data?.risk_label}</div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <div className="card p-3">High Risk Options: {data?.high_risk}</div>
        <div className="card p-3">Moderate Options: {data?.moderate}</div>
        <div className="card p-3">Safer Options: {data?.good}</div>
      </div>
      <p>{data?.explanation}</p>
      <p className="text-sm">Free preview only. Full ranking and round comparison stay on Premium — Know What To Do.</p>
      <Link className="btn-primary" href="/app/premium">
        Unlock Full Risk Analysis
      </Link>
      <Disclaimer />
    </div>
  );
}
