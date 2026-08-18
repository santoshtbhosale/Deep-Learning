"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, getAnalysisId } from "@/lib/api";
import { DemoBanner, Disclaimer, PageTitle } from "@/components/ui";

export default function Dashboard() {
  const [data, setData] = useState<any>(null);
  const [hasAnalysis, setHasAnalysis] = useState(false);

  useEffect(() => {
    api("/api/dashboard").then(setData);
    setHasAnalysis(!!getAnalysisId());
  }, []);

  const latest = data?.latest;
  return (
    <div className="space-y-5">
      <PageTitle title="मुख्यपृष्ठ" subtitle="तुमच्या गुण आणि आवडीनुसार योग्य कॉलेज शोधा." />
      <DemoBanner />
      <div className="card p-5 space-y-2">
        <p>{latest?.admission_label || "प्रवेश प्रकार निवडा"}</p>
        <p>
          निवडलेली कॉलेज: {latest ? `${latest.selected_options} / ${latest.max_options}` : "—"}
        </p>
        <p>{data?.premium ? "Premium सुरू आहे" : "Free वापर"}</p>
      </div>
      <div className="grid gap-3">
        <Link className="btn-primary text-center" href="/app/profile">
          सुरुवात करा / पुढे चला
        </Link>
        <Link className="btn-ghost text-center" href={hasAnalysis ? "/app/discover" : "/app/option-count"}>
          माझी कॉलेज
        </Link>
        <Link className="btn-ghost text-center" href="/app/preference">
          माझी Preference
        </Link>
      </div>
      <Disclaimer />
    </div>
  );
}
