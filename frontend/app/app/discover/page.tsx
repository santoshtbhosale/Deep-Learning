"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, friendlyError, getAnalysisId } from "@/lib/api";
import { ChancePill, DemoBanner, ErrorText, PageTitle } from "@/components/ui";

const STEPS = [
  "तुमची माहिती तपासत आहोत...",
  "मागील वर्षाचा Cutoff पाहत आहोत...",
  "तुमच्या Branch आणि आवडीचा विचार करत आहोत...",
  "योग्य कॉलेज शोधत आहोत...",
];

export default function DiscoverPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState(0);
  const [colleges, setColleges] = useState<any[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    const id = getAnalysisId();
    if (!id) {
      setErr("कृपया आधी CAP Round आणि कॉलेज संख्या निवडा.");
      setLoading(false);
      return;
    }
    let i = 0;
    const t = setInterval(() => {
      i += 1;
      setStep((s) => Math.min(STEPS.length - 1, s + 1));
      if (i >= STEPS.length) clearInterval(t);
    }, 700);
    api<any>(`/api/analyses/${id}/discover`)
      .then((r) => {
        setColleges(r.colleges || []);
        sessionStorage.setItem("capai_discover", JSON.stringify(r.colleges || []));
      })
      .catch((e) => setErr(friendlyError(e)))
      .finally(() => {
        setTimeout(() => setLoading(false), 2400);
      });
    return () => clearInterval(t);
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 py-8">
        <h1 className="text-3xl">तुमच्यासाठी कॉलेज शोधत आहोत...</h1>
        <ul className="space-y-3 text-lg">
          {STEPS.map((s, i) => (
            <li key={s} className={i <= step ? "text-cap-950" : "text-cap-400"}>
              {s}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageTitle title="तुमच्यासाठी कॉलेज" subtitle="तुमच्या माहितीच्या आधारावर आम्ही ही कॉलेज शोधली आहेत." />
      <DemoBanner />
      <ErrorText>{err}</ErrorText>
      {colleges.map((c, i) => (
        <div key={`${c.college_id}-${c.branch_id}`} className="card p-4 space-y-2">
          <div className="text-lg font-semibold">
            {i + 1}. {c.college_name}
          </div>
          <div>{c.branch_name}</div>
          <div className="text-sm">मागील वर्षाचा Cutoff: {c.cutoff_display ?? "—"}</div>
          <div className="text-sm">
            {c.score_label}: {c.student_score_display}
          </div>
          <ChancePill chance={c.chance} />
          <button className="btn-ghost text-sm w-full" onClick={() => setOpen(open === c.college_id + c.branch_id ? null : c.college_id + c.branch_id)}>
            अधिक माहिती
          </button>
          {open === c.college_id + c.branch_id ? (
            <div className="text-sm text-cap-800 border-t border-cap-100 pt-2">
              <p>{c.city}</p>
              <p>{c.simple_reason}</p>
              {c.is_demo ? <p className="mt-1">DEMO नमुना Cutoff.</p> : null}
            </div>
          ) : null}
        </div>
      ))}
      <button className="btn-primary w-full" disabled={!colleges.length} onClick={() => router.push("/app/select")}>
        तुम्हाला आवडणारी कॉलेज निवडा
      </button>
    </div>
  );
}
