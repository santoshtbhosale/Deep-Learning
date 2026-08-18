"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, getAdmission, getAnalysisId, setAnalysisId } from "@/lib/api";

export default function OptionCount() {
  const router = useRouter();
  const [n, setN] = useState(20);
  async function next() {
    const id = getAnalysisId();
    const payload = { admission_type: getAdmission(), cap_round: 1, max_options: n };
    const a = id
      ? await api<any>(`/api/analyses/${id}`, { method: "PATCH", body: JSON.stringify(payload) })
      : await api<any>("/api/analyses", { method: "POST", body: JSON.stringify(payload) });
    setAnalysisId(a.id);
    router.push("/app/colleges");
  }
  return (
    <div className="max-w-xl space-y-4">
      <h1 className="text-3xl">How many College + Branch options do you want to select?</h1>
      <div className="grid grid-cols-5 gap-2">
        {[10, 20, 30, 40, 50].map((x) => (
          <button key={x} className={`card py-4 ${n === x ? "ring-2 ring-cap-700" : ""}`} onClick={() => setN(x)}>
            {x}
          </button>
        ))}
      </div>
      <button className="btn-primary" onClick={next}>
        Continue
      </button>
    </div>
  );
}
