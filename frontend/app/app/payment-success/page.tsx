"use client";

import Link from "next/link";
import { admissionLabel, getAdmission } from "@/lib/api";

export default function Success() {
  const label = admissionLabel(getAdmission());
  return (
    <div className="card p-8 text-center space-y-3">
      <div className="text-5xl">🎉</div>
      <h1 className="text-3xl">Payment Successful!</h1>
      <p className="text-xl">Premium Activated</p>
      <p>Your CAP AI Premium access is active.</p>
      <p>
        Admission Type: <strong>{label}</strong>
      </p>
      <Link className="btn-primary inline-flex" href="/app/recommended">
        Start Premium Analysis
      </Link>
    </div>
  );
}
