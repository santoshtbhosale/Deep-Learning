"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api, friendlyError, getAnalysisId, getToken } from "@/lib/api";
import { Disclaimer, ErrorText, PageTitle } from "@/components/ui";
import SortableList from "@/components/SortableList";

export default function RankingPage() {
  const router = useRouter();
  const [items, setItems] = useState<any[] | null>(null);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const id = getAnalysisId();
    if (!id) return;
    api(`/api/analyses/${id}/recommended`)
      .then((r: any) => setItems(r.items))
      .catch((e) => setErr(e.status === 402 ? "premium" : friendlyError(e)));
  }, []);

  if (err === "premium") {
    return (
      <div className="card p-8 space-y-3">
        <h1 className="text-3xl">तुमच्यासाठी कॉलेजचा योग्य क्रम हवा आहे?</h1>
        <p>ही सुविधा Premium आहे.</p>
        <Link className="btn-primary inline-flex" href="/app/premium">
          ₹299 मध्ये योग्य क्रम मिळवा
        </Link>
      </div>
    );
  }

  async function persist(next: any[]) {
    const id = getAnalysisId();
    if (!id) return;
    try {
      await api(`/api/analyses/${id}/reorder`, {
        method: "POST",
        body: JSON.stringify({ order: next.map((x) => ({ college_id: x.college_id, branch_id: x.branch_id })) }),
      });
    } catch (e) {
      setErr(friendlyError(e));
    }
  }

  async function save() {
    const id = getAnalysisId();
    if (!id) return;
    await api(`/api/analyses/${id}/save`, { method: "POST" });
    setMsg("Preference Save झाली.");
    router.push("/app/final");
  }

  function download() {
    const token = getToken();
    const id = getAnalysisId();
    if (!id) return;
    fetch(`/api/analyses/${id}/report.pdf`, { headers: { Authorization: `Bearer ${token}` } })
      .then(async (r) => {
        if (r.status === 402) throw new Error("premium");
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
      .catch(() => setErr("PDF आत्ता तयार होऊ शकले नाही. कृपया पुन्हा प्रयत्न करा."));
  }

  return (
    <div className="space-y-4">
      <PageTitle title="तुमच्यासाठी योग्य कॉलेजचा क्रम तयार आहे" subtitle="तुमच्या माहिती आणि निवडीनुसार AI ने हा क्रम सुचवला आहे." />
      <ErrorText>{err && err !== "premium" ? err : ""}</ErrorText>
      {msg ? <p className="text-emerald-800">{msg}</p> : null}
      {items ? (
        <SortableList
          items={items}
          onChange={(next) => {
            setItems(next);
            persist(next);
          }}
        />
      ) : (
        <p>क्रम तयार करत आहोत...</p>
      )}
      <p className="text-sm text-cap-700">↑ ↓ क्रम बदला</p>
      <button className="btn-primary w-full" onClick={save}>
        Save करा
      </button>
      <button className="btn-ghost w-full" onClick={download}>
        PDF Download करा
      </button>
      <Disclaimer />
    </div>
  );
}
