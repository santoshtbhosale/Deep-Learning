"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { admissionLabel, api, getAdmission } from "@/lib/api";

export default function Success() {
  const [ok, setOk] = useState<boolean | null>(null);
  const [label, setLabel] = useState("");
  useEffect(() => {
    setLabel(admissionLabel(getAdmission()));
    api<{ premium: boolean }>("/api/premium/status")
      .then((r) => setOk(r.premium))
      .catch(() => setOk(false));
  }, []);
  if (ok === false) {
    return (
      <div className="card p-8 text-center space-y-3">
        <h1 className="text-3xl">Premium अजून सुरू झालेले नाही</h1>
        <p>Payment server वर तपासल्यानंतरच Premium चालू होते.</p>
        <Link className="btn-primary inline-flex" href="/app/payment">
          Payment कडे परत जा
        </Link>
      </div>
    );
  }
  return (
    <div className="card p-8 text-center space-y-3">
      <h1 className="text-3xl">Premium सुरू झाले</h1>
      <p>{label || "…"}</p>
      <Link className="btn-primary inline-flex" href="/app/ranking">
        योग्य क्रम पहा
      </Link>
    </div>
  );
}
