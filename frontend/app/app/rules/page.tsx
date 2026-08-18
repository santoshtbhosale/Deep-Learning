"use client";

import { useEffect, useState } from "react";
import { api, getAdmission, getAnalysisId } from "@/lib/api";

export default function RulesPage() {
  const [rules, setRules] = useState<any[]>([]);
  useEffect(() => {
    const type = getAdmission();
    const id = getAnalysisId();
    (async () => {
      let round = 1;
      if (id) {
        const a = await api<any>(`/api/analyses/${id}`);
        round = a.cap_round || 1;
      }
      const r = await api<any[]>(`/api/catalog/rules?admission_type=${type}&cap_round=${round}`);
      setRules(r);
    })();
  }, []);
  return (
    <div className="space-y-4">
      <h1 className="text-3xl">CAP Rules Impact</h1>
      <p>Rules come from the maintained dataset for this admission type. Do not treat DEMO placeholders as the official brochure.</p>
      {rules.map((r) => (
        <div key={r.rule_code} className="card p-5">
          <p className="font-semibold">If this option is allotted in CAP Round {r.cap_round ?? r.rule_code}…</p>
          <p className="mt-2">{r.rule}</p>
          <p className="text-sm mt-2">Source: {r.source}</p>
          {r.is_demo ? <p className="text-sm text-amber-800">DEMO placeholder — replace via Admin import.</p> : null}
        </div>
      ))}
      <p className="disclaimer">Always verify the final official CAP notice before submitting.</p>
    </div>
  );
}
