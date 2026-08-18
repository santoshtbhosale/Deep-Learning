"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, getAnalysisId } from "@/lib/api";
import { ChancePill, DemoBanner, Disclaimer } from "@/components/ui";

export default function PredictionPage() {
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    const id = getAnalysisId();
    if (!id) return;
    api(`/api/analyses/${id}/predict`, { method: "POST" })
      .then(setData)
      .catch((e) => setErr(e.message));
  }, []);
  const s = data?.summary;
  return (
    <div className="space-y-4">
      <h1 className="text-3xl">Your Options</h1>
      <DemoBanner />
      {err ? <p className="text-red-700">{err}</p> : null}
      {s ? (
        <>
          <p className="text-xl">{s.selected} Selected</p>
          <div className="grid sm:grid-cols-3 gap-3">
            <div className="card p-4">🟢 Good Chance: {s.good}</div>
            <div className="card p-4">🟡 Moderate Chance: {s.moderate}</div>
            <div className="card p-4">🔴 High Risk: {s.high_risk}</div>
          </div>
          <p className="text-2xl">Overall: {s.overall}</p>
        </>
      ) : (
        <p>Run college selection first.</p>
      )}
      <div className="space-y-2">
        {data?.items?.map((i: any) => (
          <div key={i.college_id + i.branch_id} className="card p-4 flex justify-between gap-3 flex-wrap">
            <div>
              <div className="font-semibold">
                {i.college_name} — {i.branch_name}
              </div>
              <div className="text-sm">
                Historical Cutoff: {i.historical_cutoff} · Student: {i.student_score} · Round {i.cap_round}
              </div>
            </div>
            <ChancePill risk={i.risk} />
          </div>
        ))}
      </div>
      <div className="flex gap-3">
        <Link className="btn-primary" href="/app/risk">
          Option form risk
        </Link>
        <Link className="btn-ghost" href="/app/premium">
          Unlock full ranking
        </Link>
      </div>
      <Disclaimer />
    </div>
  );
}
