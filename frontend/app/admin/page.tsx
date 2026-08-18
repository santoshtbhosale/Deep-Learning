"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import AppShell from "@/components/AppShell";

export default function AdminPage() {
  const [data, setData] = useState<any>(null);
  const [model, setModel] = useState<any>(null);
  const [err, setErr] = useState("");
  const [price, setPrice] = useState(29900);
  useEffect(() => {
    Promise.all([api("/api/admin/analytics"), api("/api/admin/model-validation")])
      .then(([a, m]) => {
        setData(a);
        setModel(m);
      })
      .catch((e) => setErr(e.message));
  }, []);
  async function savePrice() {
    await api("/api/admin/settings/price", {
      method: "POST",
      body: JSON.stringify({ premium_price_paise: price }),
    });
    alert("Price updated (audit logged).");
  }
  async function upload(dataset: string, file: File) {
    const token = localStorage.getItem("capai_token");
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch(`/api/admin/import/${dataset}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: fd,
    });
    const j = await res.json();
    alert(JSON.stringify(j));
  }
  if (err) {
    return (
      <AppShell>
        <p>{err}. Admin role required (bootstrap mobile in ADMIN_MOBILE).</p>
      </AppShell>
    );
  }
  const s = data?.students || {};
  return (
    <AppShell>
      <div className="space-y-6">
        <h1 className="text-3xl">Admin Panel</h1>
        <p className="text-sm">Student-level mobile, percentile and category are not shown here.</p>
        <div className="grid sm:grid-cols-3 gap-3">
          <div className="card p-4">Total students: {s.total}</div>
          <div className="card p-4">FE profiles: {s.fe}</div>
          <div className="card p-4">DSE profiles: {s.dse}</div>
          <div className="card p-4">Active 7d: {s.active_7d}</div>
          <div className="card p-4">Premium: {s.premium}</div>
          <div className="card p-4">Conversion: {s.conversion_rate}%</div>
          <div className="card p-4">Revenue (paise): {data?.revenue?.captured_paise}</div>
          <div className="card p-4">Failed payments: {data?.revenue?.failed_payments}</div>
          <div className="card p-4">Refunds: {data?.revenue?.refunds}</div>
        </div>
        <h2 className="text-2xl">Prediction vs Actual</h2>
        <pre className="card p-4 text-sm overflow-auto">{JSON.stringify(model, null, 2)}</pre>
        <h2 className="text-2xl">Configurable premium price</h2>
        <input type="number" className="border rounded px-3 py-2" value={price} onChange={(e) => setPrice(Number(e.target.value))} />
        <button className="btn-primary ml-2" onClick={savePrice}>
          Save price (paise)
        </button>
        <h2 className="text-2xl">Official data import</h2>
        <p className="text-sm">CSV import is audit-logged. Mark is_demo=true unless the file is official.</p>
        {["fe_cutoffs", "dse_cutoffs", "colleges", "branches", "cap_rules", "fe_seat_matrix", "dse_seat_matrix"].map((ds) => (
          <label key={ds} className="block card p-3">
            {ds}
            <input
              type="file"
              accept=".csv"
              className="block mt-2"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) upload(ds, f);
              }}
            />
          </label>
        ))}
      </div>
    </AppShell>
  );
}
