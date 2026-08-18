"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, getAdmission } from "@/lib/api";

export default function ProfilePage() {
  const router = useRouter();
  const [type, setType] = useState<"FE" | "DSE">("FE");
  const [error, setError] = useState("");
  const [fe, setFe] = useState({
    cet_percentile: 87.45,
    cet_rank: 12500,
    jee_percentile: "",
    category: "OPEN",
    gender: "Male",
    domicile: true,
    ews: false,
    tfws: false,
    home_university: "SPPU",
    location: "Pune",
  });
  const [dse, setDse] = useState({
    diploma_branch: "Computer",
    diploma_percentage: 86.5,
    merit_rank: 4000,
    category: "OPEN",
    gender: "Female",
    domicile: true,
    ews: false,
    previous_qualification: "Diploma in Engineering",
    eligibility_details: "",
    location: "Pune",
  });

  useEffect(() => {
    const t = getAdmission();
    setType(t);
  }, []);

  async function save() {
    setError("");
    try {
      if (type === "FE") {
        await api("/api/profile/fe", {
          method: "POST",
          body: JSON.stringify({
            ...fe,
            jee_percentile: fe.jee_percentile === "" ? null : Number(fe.jee_percentile),
          }),
        });
      } else {
        await api("/api/profile/dse", { method: "POST", body: JSON.stringify(dse) });
      }
      router.push("/app/cap-round");
    } catch (e: any) {
      setError(e.message);
    }
  }

  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-3xl">{type} Student Profile</h1>
      <p className="text-cap-800">Only {type}-relevant fields are collected. Engines are not mixed.</p>
      {type === "FE" ? (
        <div className="card p-5 grid gap-3">
          <label>
            MHT-CET Percentile
            <input
              type="number"
              step="0.01"
              className="w-full border rounded-lg px-3 py-2"
              value={fe.cet_percentile}
              onChange={(e) => setFe({ ...fe, cet_percentile: Number(e.target.value) })}
            />
          </label>
          <label>
            MHT-CET Rank
            <input
              type="number"
              className="w-full border rounded-lg px-3 py-2"
              value={fe.cet_rank}
              onChange={(e) => setFe({ ...fe, cet_rank: Number(e.target.value) })}
            />
          </label>
          <label>
            JEE Percentile (if applicable)
            <input
              className="w-full border rounded-lg px-3 py-2"
              value={fe.jee_percentile}
              onChange={(e) => setFe({ ...fe, jee_percentile: e.target.value })}
            />
          </label>
          <label>
            Category
            <select className="w-full border rounded-lg px-3 py-2" value={fe.category} onChange={(e) => setFe({ ...fe, category: e.target.value })}>
              {["OPEN", "OBC", "SC", "ST", "EWS"].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Gender
            <select className="w-full border rounded-lg px-3 py-2" value={fe.gender} onChange={(e) => setFe({ ...fe, gender: e.target.value })}>
              <option>Male</option>
              <option>Female</option>
              <option>Other</option>
            </select>
          </label>
          <label className="flex gap-2">
            <input type="checkbox" checked={fe.domicile} onChange={(e) => setFe({ ...fe, domicile: e.target.checked })} />
            Maharashtra Domicile
          </label>
          <label className="flex gap-2">
            <input type="checkbox" checked={fe.ews} onChange={(e) => setFe({ ...fe, ews: e.target.checked })} />
            EWS
          </label>
          <label className="flex gap-2">
            <input type="checkbox" checked={fe.tfws} onChange={(e) => setFe({ ...fe, tfws: e.target.checked })} />
            TFWS
          </label>
          <label>
            Home University / Region
            <input className="w-full border rounded-lg px-3 py-2" value={fe.home_university} onChange={(e) => setFe({ ...fe, home_university: e.target.value })} />
          </label>
        </div>
      ) : (
        <div className="card p-5 grid gap-3">
          <label>
            Diploma Branch
            <input className="w-full border rounded-lg px-3 py-2" value={dse.diploma_branch} onChange={(e) => setDse({ ...dse, diploma_branch: e.target.value })} />
          </label>
          <label>
            Diploma Percentage
            <input
              type="number"
              step="0.01"
              className="w-full border rounded-lg px-3 py-2"
              value={dse.diploma_percentage}
              onChange={(e) => setDse({ ...dse, diploma_percentage: Number(e.target.value) })}
            />
          </label>
          <label>
            Diploma Merit / Rank
            <input type="number" className="w-full border rounded-lg px-3 py-2" value={dse.merit_rank} onChange={(e) => setDse({ ...dse, merit_rank: Number(e.target.value) })} />
          </label>
          <label>
            Category
            <select className="w-full border rounded-lg px-3 py-2" value={dse.category} onChange={(e) => setDse({ ...dse, category: e.target.value })}>
              {["OPEN", "OBC", "SC", "ST", "EWS"].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Gender
            <select className="w-full border rounded-lg px-3 py-2" value={dse.gender} onChange={(e) => setDse({ ...dse, gender: e.target.value })}>
              <option>Male</option>
              <option>Female</option>
              <option>Other</option>
            </select>
          </label>
          <label className="flex gap-2">
            <input type="checkbox" checked={dse.domicile} onChange={(e) => setDse({ ...dse, domicile: e.target.checked })} />
            Domicile
          </label>
          <label className="flex gap-2">
            <input type="checkbox" checked={dse.ews} onChange={(e) => setDse({ ...dse, ews: e.target.checked })} />
            EWS where applicable
          </label>
          <label>
            Previous qualification
            <input className="w-full border rounded-lg px-3 py-2" value={dse.previous_qualification} onChange={(e) => setDse({ ...dse, previous_qualification: e.target.value })} />
          </label>
        </div>
      )}
      {error ? <p className="text-red-700">{error}</p> : null}
      <button className="btn-primary" onClick={save}>
        Save & continue
      </button>
    </div>
  );
}
