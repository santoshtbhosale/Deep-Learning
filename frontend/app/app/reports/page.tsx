"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getAnalysisId, getToken } from "@/lib/api";

export default function Reports() {
  const [id, setId] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    setId(getAnalysisId());
  }, []);
  function download() {
    const token = getToken();
    if (!id) {
      setMsg("Complete an analysis first.");
      return;
    }
    fetch(`/api/analyses/${id}/report.pdf`, { headers: { Authorization: `Bearer ${token}` } })
      .then(async (r) => {
        if (r.status === 402) throw new Error("Premium required for the complete PDF report.");
        if (!r.ok) throw new Error("Could not generate the report.");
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
      <h1 className="text-3xl">Complete Admission Report</h1>
      <ol className="list-decimal ml-5 space-y-1">
        <li>Student Profile</li>
        <li>Admission Type</li>
        <li>CAP Round</li>
        <li>Selected Options</li>
        <li>Historical Cutoff</li>
        <li>Round-wise Chance</li>
        <li>AI Recommended Preference Order</li>
        <li>Option Form Risk Score</li>
        <li>CAP Decision Simulator</li>
        <li>Seat Movement Analysis</li>
        <li>CAP Rules Impact</li>
        <li>My 20 vs Better 20</li>
        <li>Final Strategy Summary</li>
      </ol>
      {msg ? <p className="text-red-700">{msg}</p> : null}
      <button className="btn-primary" onClick={download}>
        Download PDF
      </button>
      <Link className="btn-ghost" href="/app/alternatives">
        My 20 vs Better 20
      </Link>
      <Link className="btn-ghost" href="/app/practice">
        Practice Mode
      </Link>
    </div>
  );
}
