"use client";

import { useEffect, useState } from "react";
import { api, setAnalysisId } from "@/lib/api";
import { useRouter } from "next/navigation";

export default function Saved() {
  const [rows, setRows] = useState<any[]>([]);
  const router = useRouter();
  useEffect(() => {
    api<any[]>("/api/analyses").then(setRows);
  }, []);
  async function save(id: string) {
    await api(`/api/analyses/${id}/save`, { method: "POST" });
    const list = await api<any[]>("/api/analyses");
    setRows(list);
  }
  return (
    <div className="space-y-4">
      <h1 className="text-3xl">Saved Analyses</h1>
      {rows.map((r) => (
        <div key={r.id} className="card p-4 flex justify-between">
          <div>
            <div className="font-semibold">{r.name}</div>
            <div className="text-sm">
              {r.admission_label} · Round {r.cap_round} · {r.status}
            </div>
          </div>
          <div className="flex gap-2">
            <button
              className="btn-ghost text-sm"
              onClick={() => {
                setAnalysisId(r.id);
                router.push("/app/prediction");
              }}
            >
              Open
            </button>
            <button className="btn-primary text-sm" onClick={() => save(r.id)}>
              Save
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
