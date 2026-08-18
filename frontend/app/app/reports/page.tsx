"use client";

import { useEffect, useState } from "react";
import { getAnalysisId, getToken } from "@/lib/api";
import { PageTitle } from "@/components/ui";

export default function Reports() {
  const [id, setId] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    setId(getAnalysisId());
  }, []);
  function download() {
    const token = getToken();
    if (!id) {
      setMsg("आधी Preference List तयार करा.");
      return;
    }
    fetch(`/api/analyses/${id}/report.pdf`, { headers: { Authorization: `Bearer ${token}` } })
      .then(async (r) => {
        if (r.status === 402) throw new Error("PDF साठी Premium आवश्यक आहे.");
        if (!r.ok) throw new Error("PDF तयार होऊ शकले नाही.");
        return r.blob();
      })
      .then((b) => {
        const url = URL.createObjectURL(b);
        const a = document.createElement("a");
        a.href = url;
        a.download = `cap-ai-report-${id}.pdf`;
        a.click();
      })
      .catch((e) => setMsg(e.message));
  }
  return (
    <div className="space-y-4">
      <PageTitle title="PDF Download" subtitle="तुमची Preference List PDF मध्ये ठेवा." />
      {msg ? <p className="text-red-700">{msg}</p> : null}
      <button className="btn-primary w-full" onClick={download}>
        PDF Download करा
      </button>
    </div>
  );
}
