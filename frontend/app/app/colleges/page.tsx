"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, getAdmission, getAnalysisId } from "@/lib/api";
import { ChancePill, DemoBanner, Disclaimer } from "@/components/ui";

export default function CollegesPage() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [colleges, setColleges] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [branchId, setBranchId] = useState("");
  const [selected, setSelected] = useState<any[]>([]);
  const [max, setMax] = useState(20);
  const [analysis, setAnalysis] = useState<any>(null);
  const [err, setErr] = useState("");
  const [profileScore, setProfileScore] = useState<number | null>(null);

  useEffect(() => {
    const type = getAdmission();
    Promise.all([
      api<any[]>(`/api/catalog/colleges?admission_type=${type}`),
      api<any[]>(`/api/catalog/branches?admission_type=${type}`),
      api(`/api/profile/current?admission_type=${type}`),
    ])
      .then(([c, b, prof]: any) => {
        setColleges(c);
        setBranches(b);
        if (b[0]) setBranchId(b[0].branch_id);
        const p = prof.profile;
        if (p) setProfileScore(type === "FE" ? p.fe?.cet_percentile : p.dse?.diploma_percentage);
      })
      .catch((e) => setErr(e.message));
    const id = getAnalysisId();
    if (id) {
      api(`/api/analyses/${id}`)
        .then((a: any) => {
          if (a.admission_type !== type) {
            setErr("This saved analysis is for a different admission type. Start a new analysis from CAP Round.");
            return;
          }
          setAnalysis(a);
          setMax(a.max_options);
        })
        .catch((e) => setErr(e.message));
    }
  }, []);

  const filtered = colleges.filter((c) => {
    const s = q.toLowerCase();
    const branchHit = branches.some(
      (b) => b.branch_id === branchId && (b.branch_name.toLowerCase().includes(s) || b.branch_code.toLowerCase().includes(s))
    );
    return (
      !s ||
      c.college_name.toLowerCase().includes(s) ||
      c.city.toLowerCase().includes(s) ||
      c.district.toLowerCase().includes(s) ||
      (c.university || "").toLowerCase().includes(s) ||
      branchHit
    );
  });

  async function add(college: any) {
    if (selected.length >= max) return;
    const key = `${college.college_id}-${branchId}`;
    if (selected.some((x) => `${x.college_id}-${x.branch_id}` === key)) return;
    const branch = branches.find((b) => b.branch_id === branchId);
    const type = getAdmission();
    const round = analysis?.cap_round || 1;
    let historical: number | null = null;
    try {
      const rows = await api<any[]>(
        `/api/catalog/cutoff?admission_type=${type}&college_id=${college.college_id}&branch_id=${branchId}&cap_round=${round}`
      );
      historical = rows.sort((a, b) => b.year - a.year)[0]?.cutoff ?? null;
    } catch {
      /* ignore missing DEMO cutoff */
    }
    const gap = profileScore != null && historical != null ? profileScore - historical : 0;
    const risk = gap >= 1 ? "good" : gap >= -2 ? "moderate" : "high_risk";
    setSelected((s) => [
      ...s,
      {
        college_id: college.college_id,
        college_name: college.college_name,
        branch_id: branchId,
        branch_name: branch?.branch_name,
        city: college.city,
        historical_cutoff: historical,
        student: profileScore,
        risk,
      },
    ]);
  }

  async function save() {
    const id = getAnalysisId();
    if (!id) {
      setErr("Create an analysis first (CAP round → preferences → option count).");
      return;
    }
    try {
      await api(`/api/analyses/${id}/options`, {
        method: "PUT",
        body: JSON.stringify({
          items: selected.map((s) => ({ college_id: s.college_id, branch_id: s.branch_id })),
        }),
      });
      router.push("/app/prediction");
    } catch (e: any) {
      setErr(e.message);
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-3xl">Select colleges</h1>
      <p>
        Selected Options: {selected.length} / {max}
      </p>
      <p className="text-sm text-cap-800">You remain in control. CAP AI never submits or alters an official option form.</p>
      <DemoBanner />
      {err ? <p className="text-red-700">{err}</p> : null}
      <div className="flex flex-col md:flex-row gap-2">
        <input className="flex-1 border rounded-xl px-3 py-2" placeholder="Search college, branch, city, district" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="border rounded-xl px-3 py-2" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
          {branches.map((b) => (
            <option key={b.branch_id} value={b.branch_id}>
              {b.branch_name}
            </option>
          ))}
        </select>
      </div>
      <div className="grid md:grid-cols-2 gap-3">
        {filtered.map((c) => (
          <div key={c.college_id} className="card p-4">
            <div className="font-semibold">{c.college_name}</div>
            <div className="text-sm">
              {c.city} · {c.college_type} {c.is_demo ? "· DEMO" : ""}
            </div>
            <button className="btn-ghost mt-3 text-sm" onClick={() => add(c)}>
              Add with selected branch
            </button>
          </div>
        ))}
      </div>
      <h2 className="text-2xl mt-6">Your list</h2>
      <div className="space-y-2">
        {selected.map((s) => (
          <div key={s.college_id + s.branch_id} className="card p-3 flex flex-wrap justify-between gap-2">
            <div>
              {s.college_name} — {s.branch_name}
              <div className="text-sm">
                Historical Cutoff: {s.historical_cutoff ?? "n/a"} · Student: {s.student ?? "n/a"}
              </div>
            </div>
            <ChancePill risk={s.risk} />
          </div>
        ))}
      </div>
      <button className="btn-primary" disabled={!selected.length} onClick={save}>
        Analyse my options
      </button>
      <Disclaimer compact />
    </div>
  );
}
