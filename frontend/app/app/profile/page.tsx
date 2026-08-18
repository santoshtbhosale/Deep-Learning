"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, friendlyError, getAdmission, saveAnalysis } from "@/lib/api";
import { ErrorText, PageTitle } from "@/components/ui";

const CITIES = ["Pune", "Mumbai", "Nagpur", "Nashik", "Kolhapur", "Chhatrapati Sambhajinagar", "Other"];
const FE_BRANCHES = [
  "Computer Engineering",
  "Computer Science and Engineering",
  "Information Technology",
  "Artificial Intelligence and Data Science",
  "Electronics and Telecommunication",
  "Electrical Engineering",
  "Mechanical Engineering",
  "Civil Engineering",
];
const DSE_ENG_BRANCHES = [
  "Computer Engineering",
  "Information Technology",
  "Electronics and Telecommunication",
  "Electrical Engineering",
  "Mechanical Engineering",
  "Civil Engineering",
  "Automobile Engineering",
];

export default function ProfilePage() {
  const router = useRouter();
  const [type, setType] = useState<"FE" | "DSE">("FE");
  const [error, setError] = useState("");
  const [branches, setBranches] = useState<string[]>([]);
  const [fe, setFe] = useState({
    cet_percentile: "",
    category: "OPEN",
    gender: "Male",
    domicile: true,
    ews: false,
    tfws: false,
    preferred_branch: "Computer Engineering",
    preferred_location: "Pune",
  });
  const [dse, setDse] = useState({
    diploma_branch: "Computer",
    diploma_percentage: "",
    merit_rank: "",
    category: "OPEN",
    gender: "Female",
    domicile: true,
    ews: false,
    preferred_branch: "Computer Engineering",
    preferred_location: "Pune",
  });

  useEffect(() => {
    const t = getAdmission();
    setType(t);
    api<any[]>(`/api/catalog/branches?admission_type=${t}`)
      .then((b) => {
        const names = b.map((x) => x.branch_name);
        setBranches(names.length ? names : t === "FE" ? FE_BRANCHES : DSE_ENG_BRANCHES);
      })
      .catch(() => setBranches(t === "FE" ? FE_BRANCHES : DSE_ENG_BRANCHES));
    api(`/api/profile/current?admission_type=${t}`)
      .then((r: any) => {
        const p = r.profile;
        if (!p) return;
        if (t === "FE" && p.fe) {
          setFe((f) => ({
            ...f,
            cet_percentile: p.fe.cet_percentile ?? "",
            category: p.category || "OPEN",
            gender: p.gender || "Male",
            domicile: !!p.domicile,
            ews: !!p.ews,
            tfws: !!p.tfws,
            preferred_location: p.location || "Pune",
          }));
        }
        if (t === "DSE" && p.dse) {
          setDse((d) => ({
            ...d,
            diploma_branch: p.dse.diploma_branch || "Computer",
            diploma_percentage: p.dse.diploma_percentage ?? "",
            merit_rank: p.dse.merit_rank ?? "",
            category: p.category || "OPEN",
            gender: p.gender || "Female",
            domicile: !!p.domicile,
            ews: !!p.ews,
            preferred_location: p.location || "Pune",
          }));
        }
      })
      .catch(() => undefined);
  }, []);

  async function save() {
    setError("");
    try {
      if (type === "FE") {
        const pct = Number(fe.cet_percentile);
        if (Number.isNaN(pct) || pct < 0 || pct > 100) {
          setError("कृपया योग्य Percentile टाका.");
          return;
        }
        await api("/api/profile/fe", {
          method: "POST",
          body: JSON.stringify({
            cet_percentile: pct,
            category: fe.category,
            gender: fe.gender,
            domicile: fe.domicile,
            ews: fe.ews,
            tfws: fe.tfws,
            location: fe.preferred_location,
          }),
        });
        await saveAnalysis({ preferred_branch: fe.preferred_branch, preferred_location: fe.preferred_location });
      } else {
        const pct = Number(dse.diploma_percentage);
        if (Number.isNaN(pct) || pct < 0 || pct > 100) {
          setError("कृपया योग्य Diploma Percentage टाका.");
          return;
        }
        await api("/api/profile/dse", {
          method: "POST",
          body: JSON.stringify({
            diploma_branch: dse.diploma_branch,
            diploma_percentage: pct,
            merit_rank: dse.merit_rank === "" ? null : Number(dse.merit_rank),
            category: dse.category,
            gender: dse.gender,
            domicile: dse.domicile,
            ews: dse.ews,
            location: dse.preferred_location,
          }),
        });
        await saveAnalysis({ preferred_branch: dse.preferred_branch, preferred_location: dse.preferred_location });
      }
      router.push("/app/cap-round");
    } catch (e) {
      setError(friendlyError(e));
    }
  }

  const branchOptions = branches.length ? branches : type === "FE" ? FE_BRANCHES : DSE_ENG_BRANCHES;

  return (
    <div className="max-w-2xl space-y-4">
      <PageTitle title="तुमची माहिती भरा" subtitle={type === "FE" ? "तुमच्या माहितीच्या आधारावर आम्ही योग्य कॉलेज शोधू." : "तुमच्या Diploma आणि प्रवेशाच्या माहितीनुसार योग्य कॉलेज शोधू."} />
      {type === "FE" ? (
        <div className="card p-5 grid gap-4">
          <label>
            CET Percentile
            <input
              type="number"
              step="0.01"
              className="w-full border rounded-lg px-3 py-2"
              value={fe.cet_percentile}
              onChange={(e) => setFe({ ...fe, cet_percentile: e.target.value })}
              placeholder="उदा. 87.45"
            />
          </label>
          <label>
            Category
            <select className="w-full border rounded-lg px-3 py-2" value={fe.category} onChange={(e) => setFe({ ...fe, category: e.target.value })}>
              {["OPEN", "OBC", "SC", "ST", "EWS", "NT", "VJ", "SBC"].map((c) => (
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
          <label className="flex gap-2 items-center">
            <input type="checkbox" checked={fe.domicile} onChange={(e) => setFe({ ...fe, domicile: e.target.checked })} />
            Maharashtra Domicile
          </label>
          <label className="flex gap-2 items-center">
            <input type="checkbox" checked={fe.ews} onChange={(e) => setFe({ ...fe, ews: e.target.checked })} />
            EWS
          </label>
          <label className="flex gap-2 items-center">
            <input type="checkbox" checked={fe.tfws} onChange={(e) => setFe({ ...fe, tfws: e.target.checked })} />
            TFWS
          </label>
          <label>
            Preferred Branch
            <select className="w-full border rounded-lg px-3 py-2" value={fe.preferred_branch} onChange={(e) => setFe({ ...fe, preferred_branch: e.target.value })}>
              {branchOptions.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Preferred City/Location
            <select className="w-full border rounded-lg px-3 py-2" value={fe.preferred_location} onChange={(e) => setFe({ ...fe, preferred_location: e.target.value })}>
              {CITIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
        </div>
      ) : (
        <div className="card p-5 grid gap-4">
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
              onChange={(e) => setDse({ ...dse, diploma_percentage: e.target.value })}
              placeholder="उदा. 86.50"
            />
          </label>
          <label>
            Merit/Rank
            <input
              type="number"
              className="w-full border rounded-lg px-3 py-2"
              value={dse.merit_rank}
              onChange={(e) => setDse({ ...dse, merit_rank: e.target.value })}
              placeholder="असल्यास"
            />
          </label>
          <label>
            Category
            <select className="w-full border rounded-lg px-3 py-2" value={dse.category} onChange={(e) => setDse({ ...dse, category: e.target.value })}>
              {["OPEN", "OBC", "SC", "ST", "EWS", "NT", "VJ", "SBC"].map((c) => (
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
          <label className="flex gap-2 items-center">
            <input type="checkbox" checked={dse.domicile} onChange={(e) => setDse({ ...dse, domicile: e.target.checked })} />
            Domicile
          </label>
          <label className="flex gap-2 items-center">
            <input type="checkbox" checked={dse.ews} onChange={(e) => setDse({ ...dse, ews: e.target.checked })} />
            EWS
          </label>
          <label>
            Preferred Engineering Branch
            <select className="w-full border rounded-lg px-3 py-2" value={dse.preferred_branch} onChange={(e) => setDse({ ...dse, preferred_branch: e.target.value })}>
              {branchOptions.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Preferred City/Location
            <select className="w-full border rounded-lg px-3 py-2" value={dse.preferred_location} onChange={(e) => setDse({ ...dse, preferred_location: e.target.value })}>
              {CITIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
        </div>
      )}
      <ErrorText>{error}</ErrorText>
      <button className="btn-primary w-full" onClick={save}>
        पुढे चला
      </button>
    </div>
  );
}
