"use client";

import { useState } from "react";
import Link from "next/link";
import { api, getAnalysisId } from "@/lib/api";
import { Disclaimer } from "@/components/ui";

export default function Practice() {
  const [round, setRound] = useState(1);
  const [result, setResult] = useState<any>(null);
  const [err, setErr] = useState("");
  async function run() {
    setErr("");
    const id = getAnalysisId();
    try {
      const r = await api(`/api/analyses/${id}/practice?cap_round=${round}`);
      setResult(r);
    } catch (e: any) {
      setErr(e.status === 402 ? "premium" : e.message);
    }
  }
  if (err === "premium") {
    return (
      <div className="card p-8">
        CAP Practice Mode is Premium. <Link href="/app/premium">Unlock</Link>
      </div>
    );
  }
  return (
    <div className="space-y-4 max-w-xl">
      <h1 className="text-3xl">CAP Practice Mode</h1>
      <p className="font-semibold">Practice / Historical Simulation — Not Official Allotment</p>
      <select className="border rounded-lg px-3 py-2" value={round} onChange={(e) => setRound(Number(e.target.value))}>
        <option value={1}>Simulate CAP Round 1</option>
        <option value={2}>Simulate CAP Round 2</option>
        <option value={3}>Simulate CAP Round 3</option>
        <option value={4}>Simulate CAP Round 4</option>
      </select>
      <button className="btn-primary" onClick={run}>
        Run simulation
      </button>
      {result?.simulated_allotment ? (
        <div className="card p-5">
          Simulated Allotment: {result.simulated_allotment.college_name} — {result.simulated_allotment.branch_name}
          <div>Preference No. {result.simulated_allotment.preference_number}</div>
        </div>
      ) : result ? (
        <p>{result.empty_note}</p>
      ) : null}
      <Link href="/app/recommended" className="btn-ghost">
        Try Different Preference Order
      </Link>
      <Disclaimer />
    </div>
  );
}
