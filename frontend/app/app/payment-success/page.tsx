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
        <h1 className="text-3xl">Premium is not active yet</h1>
        <p>Payment must be verified on the server before Premium features unlock. The client cannot activate Premium by itself.</p>
        <Link className="btn-primary inline-flex" href="/app/payment">
          Return to payment
        </Link>
      </div>
    );
  }
  return (
    <div className="card p-8 text-center space-y-3">
      <div className="text-5xl">🎉</div>
      <h1 className="text-3xl">Payment Successful!</h1>
      <p className="text-xl">Premium Activated</p>
      <p>Your CAP AI Premium access is active.</p>
      <p>
        Admission Type: <strong>{label || "…"}</strong>
      </p>
      <Link className="btn-primary inline-flex" href="/app/recommended">
        Start Premium Analysis
      </Link>
    </div>
  );
}
