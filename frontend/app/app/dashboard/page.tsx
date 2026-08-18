"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { DemoBanner, Disclaimer } from "@/components/ui";

export default function Dashboard() {
  const [data, setData] = useState<any>(null);
  useEffect(() => {
    api("/api/dashboard").then(setData);
  }, []);
  const latest = data?.latest;
  return (
    <div className="space-y-4">
      <h1 className="text-3xl">Dashboard</h1>
      <DemoBanner />
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          [latest?.qualification?.type || "Qualification", latest?.qualification?.value ?? "—"],
          ["Selected Options", latest ? `${latest.selected_options} / ${latest.max_options}` : "—"],
          ["Risk Score", latest?.risk_score ?? "—"],
          ["Premium Status", data?.premium ? "Active" : "Free"],
          ["Good Chances", latest?.good ?? 0],
          ["Moderate Chances", latest?.moderate ?? 0],
          ["High Risk", latest?.high_risk ?? 0],
          ["Student ID", data?.public_id],
        ].map(([k, v]) => (
          <div key={String(k)} className="card p-4">
            <div className="text-sm text-cap-700">{k}</div>
            <div className="text-2xl mt-1">{v}</div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        <Link className="btn-primary" href="/app/profile">
          Continue analysis
        </Link>
        <Link className="btn-ghost" href="/app/colleges">
          Select colleges
        </Link>
      </div>
      <Disclaimer />
    </div>
  );
}
