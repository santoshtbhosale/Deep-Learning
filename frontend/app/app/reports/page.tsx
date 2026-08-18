"use client";

import Link from "next/link";
import { getAnalysisId, getToken } from "@/lib/api";

export default function Reports() {
  const id = typeof window !== "undefined" ? getAnalysisId() : null;
  function download() {
    const token = getToken();
    fetch(`/api/analyses/${id}/report.pdf`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => {
        if (r.status === 402) throw new Error("premium");
        return r.blob();
      })
      .then((b) => {
        const url = URL.createObjectURL(b);
        const a = document.createElement("a");
        a.href = url;
        a.download = `cap-ai-report-${id}.pdf`;
        a.click();
      })
      .catch(() => alert("Premium required, or complete an analysis first."));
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
