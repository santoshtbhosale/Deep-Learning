"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, getAnalysisId } from "@/lib/api";
import { Disclaimer } from "@/components/ui";

export default function Simulator() {
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    const id = getAnalysisId();
    if (!id) return;
    api(`/api/analyses/${id}/decision-simulator`)
      .then(setData)
      .catch((e) => setErr(e.status === 402 ? "premium" : e.message));
  }, []);
  if (err === "premium") {
    return (
      <div className="card p-8">
        CAP Decision Simulator is Premium. <Link href="/app/premium">Unlock</Link>
      </div>
    );
  }
  const s = data?.strategies || {};
  return (
    <div className="space-y-4">
      <h1 className="text-3xl">CAP Decision Simulator</h1>
      <p>Simulations / estimates — not official allotment.</p>
      <div className="grid md:grid-cols-3 gap-3">
        <div className="card p-5">
          <h2 className="text-xl">Dream Strategy</h2>
          <p>Higher competition.</p>
          <p className="text-4xl mt-3">{s.dream?.estimated_chance_percent ?? "—"}%</p>
        </div>
        <div className="card p-5">
          <h2 className="text-xl">Balanced Strategy</h2>
          <p>Balance preference and probability.</p>
          <p className="text-4xl mt-3">{s.balanced?.estimated_chance_percent ?? "—"}%</p>
        </div>
        <div className="card p-5">
          <h2 className="text-xl">Safe Strategy</h2>
          <p>Prioritize higher historical probability.</p>
          <p className="text-4xl mt-3">{s.safe?.estimated_chance_percent ?? "—"}%</p>
        </div>
      </div>
      <Disclaimer />
    </div>
  );
}
