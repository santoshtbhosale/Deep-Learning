"use client";

import { useEffect, useState } from "react";
import { api, getAnalysisId } from "@/lib/api";
import { Disclaimer } from "@/components/ui";
import Link from "next/link";

export default function Recommended() {
  const [items, setItems] = useState<any[] | null>(null);
  const [err, setErr] = useState("");
  const [warn, setWarn] = useState("");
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
        <h1 className="text-3xl">AI Recommended Preference Order</h1>
        <p className="mt-3">This is the main Premium feature. Unlock to rank the options you selected.</p>
        <Link className="btn-primary mt-4 inline-flex" href="/app/premium">
          Unlock Premium
        </Link>
      </div>
    );
  }
  async function move(i: number, dir: number) {
    if (!items) return;
    const next = [...items];
    const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    setItems(next);
    const id = getAnalysisId();
    const r = await api<any>(`/api/analyses/${id}/reorder`, {
      method: "POST",
      body: JSON.stringify({ order: next.map((x) => ({ college_id: x.college_id, branch_id: x.branch_id })) }),
    });
    if (r.warning) setWarn(r.warning);
  }
  return (
    <div className="space-y-4">
      <h1 className="text-3xl">AI Recommended Preference Order</h1>
      <p>Ranking uses branch fit, college preference, cutoff fit, CAP movement, probability, location and your priorities — not probability alone.</p>
      {warn ? <p className="bg-orange-50 border border-orange-200 rounded-xl p-3">{warn}</p> : null}
      {items?.map((it, i) => (
        <div key={it.college_id + it.branch_id} className="card p-4">
          <div className="flex justify-between gap-2">
            <div>
              {it.rank}. {it.college_name} — {it.branch_name} — {Math.round(it.score)}%
            </div>
            <div className="flex gap-2">
              <button className="btn-ghost text-sm" onClick={() => move(i, -1)}>
                Up
              </button>
              <button className="btn-ghost text-sm" onClick={() => move(i, 1)}>
                Down
              </button>
              <Link className="btn-ghost text-sm" href={`/app/explain?rank=${it.rank}`}>
                Why is this #{it.rank}?
              </Link>
            </div>
          </div>
        </div>
      ))}
      <Disclaimer />
    </div>
  );
}
