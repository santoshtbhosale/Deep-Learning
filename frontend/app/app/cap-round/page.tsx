"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, getAdmission, getAnalysisId, setAnalysisId } from "@/lib/api";

export default function CapRound() {
  const router = useRouter();
  const [round, setRound] = useState(1);
  const [all, setAll] = useState(false);
  const [err, setErr] = useState("");

  async function next() {
    setErr("");
    try {
      const existing = getAnalysisId();
      const payload = {
        admission_type: getAdmission(),
        cap_round: round,
        compare_all_rounds: all,
        max_options: 20,
      };
      const a = existing
        ? await api<any>(`/api/analyses/${existing}`, { method: "PATCH", body: JSON.stringify(payload) })
        : await api<any>("/api/analyses", { method: "POST", body: JSON.stringify(payload) });
      setAnalysisId(a.id);
      router.push("/app/preferences");
    } catch (e: any) {
      if (e.status === 402) setErr("Compare All Rounds is Premium. You can still analyse one round on the free plan.");
      else setErr(e.message);
    }
  }

  return (
    <div className="max-w-xl space-y-4">
      <h1 className="text-3xl">Which CAP Round do you want to analyse?</h1>
      {[1, 2, 3, 4].map((r) => (
        <label key={r} className="card p-4 flex gap-3 items-center">
          <input type="radio" checked={round === r} onChange={() => setRound(r)} />
          CAP Round {r}
        </label>
      ))}
      <label className="card p-4 flex gap-3 items-center border-amber-200">
        <input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} />
        <span>
          Compare All Rounds <span className="text-amber-700">Premium</span>
        </span>
      </label>
      {err ? <p className="text-red-700">{err}</p> : null}
      <button className="btn-primary" onClick={next}>
        Continue
      </button>
    </div>
  );
}
