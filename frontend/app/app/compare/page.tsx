"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, getAnalysisId } from "@/lib/api";
import { Disclaimer } from "@/components/ui";

export default function ComparePage() {
  const [rows, setRows] = useState<any[] | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    const id = getAnalysisId();
    if (!id) return;
    api(`/api/analyses/${id}/compare-rounds`)
      .then((r: any) => setRows(r.rows))
      .catch((e) => setErr(e.status === 402 ? "premium" : e.message));
  }, []);
  if (err === "premium") {
    return (
      <div className="card p-8">
        Compare All CAP Rounds is Premium. <Link href="/app/premium">Unlock</Link>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <h1 className="text-3xl">Compare All CAP Rounds</h1>
      <p className="text-sm">Estimated chance based on historical data. Never a guaranteed admission.</p>
      <div className="overflow-x-auto card">
        <table className="min-w-full text-left">
          <thead>
            <tr className="bg-cap-50">
              <th className="p-3">College</th>
              <th className="p-3">CAP 1</th>
              <th className="p-3">CAP 2</th>
              <th className="p-3">CAP 3</th>
              <th className="p-3">CAP 4</th>
            </tr>
          </thead>
          <tbody>
            {rows?.map((r) => (
              <tr key={r.college_name + r.branch_name} className="border-t">
                <td className="p-3">
                  {r.college_name}
                  <div className="text-sm text-cap-700">{r.branch_name}</div>
                </td>
                <td className="p-3">{r.cap_1}%</td>
                <td className="p-3">{r.cap_2}%</td>
                <td className="p-3">{r.cap_3}%</td>
                <td className="p-3">{r.cap_4}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Disclaimer />
    </div>
  );
}
