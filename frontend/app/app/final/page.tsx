"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { admissionLabel, api, friendlyError, getAdmission, getAnalysisId, getToken } from "@/lib/api";
import { Disclaimer, ErrorText, PageTitle } from "@/components/ui";

export default function FinalPage() {
  const router = useRouter();
  const [analysis, setAnalysis] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const id = getAnalysisId();
    if (!id) {
      setErr("Preference List अजून तयार नाही.");
      return;
    }
    Promise.all([api(`/api/analyses/${id}`), api(`/api/analyses/${id}/options`)])
      .then(([a, o]: any[]) => {
        setAnalysis(a);
        setItems(o.items || []);
      })
      .catch((e) => setErr(friendlyError(e)));
  }, []);

  async function save() {
    const id = getAnalysisId();
    if (!id) return;
    await api(`/api/analyses/${id}/save`, { method: "POST" });
    setMsg("Preference Save झाली.");
  }

  function download() {
    const token = getToken();
    const id = getAnalysisId();
    if (!id) return;
    fetch(`/api/analyses/${id}/report.pdf`, { headers: { Authorization: `Bearer ${token}` } })
      .then(async (r) => {
        if (r.status === 402) {
          router.push("/app/premium");
          throw new Error("premium");
        }
        if (!r.ok) throw new Error("pdf");
        return r.blob();
      })
      .then((b) => {
        const url = URL.createObjectURL(b);
        const a = document.createElement("a");
        a.href = url;
        a.download = `cap-ai-preference-${id}.pdf`;
        a.click();
      })
      .catch((e) => {
        if (String(e.message) !== "premium") setErr("PDF आत्ता तयार होऊ शकले नाही. कृपया पुन्हा प्रयत्न करा.");
      });
  }

  return (
    <div className="space-y-4">
      <PageTitle title="तुमची Preference List तयार आहे ✅" />
      <div className="card p-4 space-y-1">
        <p>
          Admission: <strong>{analysis?.admission_label || admissionLabel(getAdmission())}</strong>
        </p>
        <p>
          CAP Round: <strong>CAP Round {analysis?.cap_round || "—"}</strong>
        </p>
        <p>
          Number of Colleges: <strong>{analysis?.max_options || items.length}</strong>
        </p>
      </div>
      {items.map((it, i) => (
        <div key={`${it.college_id}-${it.branch_id}`} className="card p-4">
          {i + 1}. {it.college_name} — {it.branch_name}
        </div>
      ))}
      <ErrorText>{err}</ErrorText>
      {msg ? <p className="text-emerald-800">{msg}</p> : null}
      <button className="btn-primary w-full" onClick={save}>
        Preference Save करा
      </button>
      <button className="btn-ghost w-full" onClick={download}>
        PDF Download करा
      </button>
      <button className="btn-ghost w-full" onClick={() => router.push("/app/preference")}>
        पुन्हा क्रम बदला
      </button>
      <Disclaimer />
    </div>
  );
}
