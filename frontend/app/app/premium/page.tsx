"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

export default function PremiumPage() {
  const router = useRouter();
  const [plan, setPlan] = useState<any>(null);
  useEffect(() => {
    api("/api/premium/plan").then(setPlan);
  }, []);
  return (
    <div className="max-w-xl space-y-4">
      <h1 className="text-4xl">CAP AI Premium</h1>
      <div className="text-5xl text-amber-700">{plan?.amount_display || "₹299"}</div>
      <h2 className="text-2xl">{plan?.plan}</h2>
      <p>One-time payment. Valid for {plan?.season}.</p>
      <ul className="space-y-2">
        {plan?.features?.map((f: string) => (
          <li key={f}>✓ {f}</li>
        ))}
      </ul>
      <p className="text-sm">
        Free = Know Your Chances. Premium = Know What To Do. Pricing is configured in Admin — not hardcoded in the client
        as the source of truth.
      </p>
      <button className="btn-primary w-full" onClick={() => router.push("/app/payment")}>
        Unlock Premium — {plan?.amount_display || "₹299"}
      </button>
    </div>
  );
}
