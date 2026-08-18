"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, getAnalysisId } from "@/lib/api";
import { Disclaimer } from "@/components/ui";

export default function Alternatives() {
  const [data, setData] = useState<any>(null);
  const [visible, setVisible] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => {
    const id = getAnalysisId();
    if (!id) return;
    api(`/api/analyses/${id}/alternatives`)
      .then(setData)
      .catch((e) => setErr(e.status === 402 ? "premium" : e.message));
  }, []);
  if (err === "premium") {
    return (
      <div className="card p-8">
        My 20 vs Better Balanced 20 is Premium. <Link href="/app/premium">Unlock</Link>
      </div>
    );
  }
  async function add(item: any) {
    const id = getAnalysisId();
    await api(`/api/analyses/${id}/add-option`, { method: "POST", body: JSON.stringify(item) });
    alert("Added to My Options. Nothing was submitted to official CAP.");
  }
  return (
    <div className="space-y-4">
      <h1 className="text-3xl">My 20 vs Better Balanced 20</h1>
      <div className="grid md:grid-cols-2 gap-3">
        <div className="card p-5">
          Current Option List: {data?.current_score} / 100
        </div>
        <div className="card p-5">AI Balanced Score: {data?.balanced_score} / 100</div>
      </div>
      <p>{data?.message}</p>
      <button className="btn-primary" onClick={() => setVisible(true)}>
        View Alternatives
      </button>
      {visible
        ? data?.alternatives?.map((a: any) => (
            <div key={a.college_id + a.branch_id} className="card p-4 flex justify-between">
              <div>
                {a.college_name} — {a.branch_name} ({a.city})
              </div>
              <div className="flex gap-2">
                <button className="btn-primary text-sm" onClick={() => add(a)}>
                  Add to My Options
                </button>
                <button className="btn-ghost text-sm">Ignore</button>
              </div>
            </div>
          ))
        : null}
      <p className="text-sm">Alternatives are never added silently.</p>
      <Disclaimer />
    </div>
  );
}
