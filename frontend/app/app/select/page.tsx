"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, friendlyError, getAnalysisId } from "@/lib/api";
import { ChancePill, DemoBanner, ErrorText, PageTitle } from "@/components/ui";

export default function SelectCollegesPage() {
  const router = useRouter();
  const [colleges, setColleges] = useState<any[]>([]);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [max, setMax] = useState(20);
  const [err, setErr] = useState("");

  useEffect(() => {
    const cached = sessionStorage.getItem("capai_discover");
    if (cached) {
      try {
        setColleges(JSON.parse(cached));
      } catch {
        /* ignore */
      }
    }
    const id = getAnalysisId();
    if (!id) return;
    api<any>(`/api/analyses/${id}`).then((a) => setMax(a.max_options));
    if (!cached) {
      api<any>(`/api/analyses/${id}/discover`)
        .then((r) => setColleges(r.colleges || []))
        .catch((e) => setErr(friendlyError(e)));
    }
  }, []);

  function toggle(key: string) {
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else if (next.size < max) next.add(key);
      return next;
    });
  }

  async function next() {
    const id = getAnalysisId();
    if (!id) {
      setErr("कृपया आधी CAP Round निवडा.");
      return;
    }
    const items = colleges
      .filter((c) => picked.has(`${c.college_id}-${c.branch_id}`))
      .map((c) => ({ college_id: c.college_id, branch_id: c.branch_id }));
    if (!items.length) {
      setErr("कृपया किमान एक कॉलेज निवडा.");
      return;
    }
    try {
      await api(`/api/analyses/${id}/options`, { method: "PUT", body: JSON.stringify({ items }) });
      router.push("/app/preference");
    } catch (e) {
      setErr(friendlyError(e));
    }
  }

  return (
    <div className="space-y-4">
      <PageTitle title="तुम्हाला आवडणारी कॉलेज निवडा" subtitle="यापैकी तुम्हाला ज्या कॉलेजमध्ये प्रवेश घ्यायला आवडेल ती निवडा." />
      <p className="text-lg font-semibold">
        निवडलेली कॉलेज: {picked.size} / {max}
      </p>
      <DemoBanner />
      <ErrorText>{err}</ErrorText>
      {colleges.map((c) => {
        const key = `${c.college_id}-${c.branch_id}`;
        return (
          <label key={key} className="card p-4 flex gap-3 items-start">
            <input type="checkbox" className="mt-1 w-5 h-5" checked={picked.has(key)} onChange={() => toggle(key)} />
            <div className="flex-1 space-y-1">
              <div className="font-semibold">{c.college_name}</div>
              <div>{c.branch_name}</div>
              <div className="text-sm">Cutoff: {c.cutoff_display ?? "—"}</div>
              <ChancePill chance={c.chance} />
            </div>
          </label>
        );
      })}
      <div className="flex flex-col gap-3">
        <button className="btn-ghost w-full" onClick={() => setPicked(new Set())}>
          पुन्हा निवडा
        </button>
        <button className="btn-primary w-full" onClick={next} disabled={!picked.size}>
          पुढे चला
        </button>
      </div>
    </div>
  );
}
