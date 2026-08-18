"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, getAdmission, getAnalysisId, setAnalysisId } from "@/lib/api";

const CITIES = ["Pune", "Mumbai", "Nagpur", "Nashik", "Kolhapur", "Chhatrapati Sambhajinagar", "Other"];
const TYPES = ["All", "Government", "Government Aided", "Private"];

export default function Preferences() {
  const router = useRouter();
  const [branches, setBranches] = useState<any[]>([]);
  const [form, setForm] = useState({
    preferred_branch: "Computer Engineering",
    preferred_location: "Pune",
    college_type: "All",
    hostel_required: false,
    fee_preference: "Any",
  });

  useEffect(() => {
    api<any[]>(`/api/catalog/branches?admission_type=${getAdmission()}`).then((b) => {
      setBranches(b);
      if (b[0]) setForm((f) => ({ ...f, preferred_branch: b[0].branch_name }));
    });
  }, []);

  async function next() {
    const id = getAnalysisId();
    const payload = { admission_type: getAdmission(), cap_round: 1, max_options: 20, ...form };
    const a = id
      ? await api<any>(`/api/analyses/${id}`, { method: "PATCH", body: JSON.stringify(payload) })
      : await api<any>("/api/analyses", { method: "POST", body: JSON.stringify(payload) });
    setAnalysisId(a.id);
    router.push("/app/option-count");
  }

  return (
    <div className="max-w-xl space-y-4">
      <h1 className="text-3xl">Preferences</h1>
      <label className="block">
        Preferred Branch
        <select className="w-full border rounded-lg px-3 py-2" value={form.preferred_branch} onChange={(e) => setForm({ ...form, preferred_branch: e.target.value })}>
          {branches.map((b) => (
            <option key={b.branch_id}>{b.branch_name}</option>
          ))}
        </select>
      </label>
      <label className="block">
        Preferred Location
        <select className="w-full border rounded-lg px-3 py-2" value={form.preferred_location} onChange={(e) => setForm({ ...form, preferred_location: e.target.value })}>
          {CITIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <label className="block">
        College Type
        <select className="w-full border rounded-lg px-3 py-2" value={form.college_type} onChange={(e) => setForm({ ...form, college_type: e.target.value })}>
          {TYPES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <label className="flex gap-2">
        <input type="checkbox" checked={form.hostel_required} onChange={(e) => setForm({ ...form, hostel_required: e.target.checked })} />
        Hostel Required
      </label>
      <label className="block">
        Fee Preference
        <input className="w-full border rounded-lg px-3 py-2" value={form.fee_preference} onChange={(e) => setForm({ ...form, fee_preference: e.target.value })} />
      </label>
      <button className="btn-primary" onClick={next}>
        Continue
      </button>
    </div>
  );
}
