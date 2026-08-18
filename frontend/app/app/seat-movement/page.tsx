"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, ReferenceLine } from "recharts";
import { api, getAnalysisId } from "@/lib/api";
import { Disclaimer } from "@/components/ui";

export default function SeatMovement() {
  const [series, setSeries] = useState<any[]>([]);
  const [err, setErr] = useState("");
  useEffect(() => {
    const id = getAnalysisId();
    if (!id) return;
    api(`/api/analyses/${id}/seat-movement`)
      .then((r: any) => setSeries(r.series || []))
      .catch((e) => setErr(e.status === 402 ? "premium" : e.message));
  }, []);
  if (err === "premium") {
    return (
      <div className="card p-8">
        Seat Movement Simulator is Premium. <Link href="/app/premium">Unlock</Link>
      </div>
    );
  }
  const first = series[0];
  const data = first?.points?.map((p: any) => ({ round: `CAP ${p.round}`, cutoff: p.cutoff })) || [];
  return (
    <div className="space-y-4">
      <h1 className="text-3xl">Seat Movement Simulator</h1>
      {first ? (
        <div className="card p-4 h-72">
          <ResponsiveContainer>
            <LineChart data={data}>
              <XAxis dataKey="round" />
              <YAxis domain={["auto", "auto"]} />
              <Tooltip />
              <Line type="monotone" dataKey="cutoff" stroke="#6D28D9" />
              <ReferenceLine y={first.student_score} stroke="#059669" label="You" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : null}
      {first ? (
        <div className="grid sm:grid-cols-2 gap-2">
          {Object.entries(first.round_labels || {}).map(([r, lab]) => (
            <div key={r} className="card p-3">
              CAP {r} — {String(lab)}
            </div>
          ))}
        </div>
      ) : null}
      <p className="text-sm">Do not treat historical movement as certainty.</p>
      <Disclaimer />
    </div>
  );
}
