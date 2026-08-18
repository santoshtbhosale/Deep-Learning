"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, getAnalysisId } from "@/lib/api";

export default function OptionsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [max, setMax] = useState(20);
  useEffect(() => {
    const id = getAnalysisId();
    if (!id) return;
    api(`/api/analyses/${id}`).then((a: any) => setMax(a.max_options));
    api(`/api/analyses/${id}/predict`, { method: "POST" })
      .then((r: any) => setItems(r.items || []))
      .catch(() => setItems([]));
  }, []);
  return (
    <div className="space-y-4">
      <h1 className="text-3xl">My Options</h1>
      <p>
        Selected Options: {items.length} / {max}
      </p>
      {items.map((s, i) => (
        <div key={i} className="card p-4">
          {i + 1}. {s.college_name} — {s.branch_name}
        </div>
      ))}
      <Link className="btn-primary" href="/app/colleges">
        Edit selection
      </Link>
    </div>
  );
}
