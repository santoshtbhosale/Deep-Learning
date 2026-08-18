"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, friendlyError } from "@/lib/api";
import { ErrorText, PageTitle } from "@/components/ui";

export default function PaymentPage() {
  const router = useRouter();
  const [order, setOrder] = useState<any>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    api("/api/premium/order", { method: "POST" })
      .then(setOrder)
      .catch((e) => setErr(friendlyError(e)));
  }, []);
  async function payTest() {
    try {
      await api("/api/premium/verify", {
        method: "POST",
        body: JSON.stringify({ order_id: order.order_id }),
      });
      router.push("/app/payment-success");
    } catch (e) {
      setErr(friendlyError(e));
    }
  }
  return (
    <div className="max-w-lg space-y-4">
      <PageTitle title="Premium सुरू करा" />
      <div className="card p-5">
        <div>CAP AI Premium</div>
        <div className="text-3xl mt-2">₹{order ? order.amount / 100 : "299"}</div>
        <p className="mt-2">पूर्ण 2026–27 Admission Season</p>
        <p className="text-sm mt-2">UPI · Credit Card · Debit Card · Net Banking</p>
      </div>
      {order?.test_mode ? (
        <p className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm">TEST MODE. Payment नंतर Premium backend verification नंतरच सुरू होते.</p>
      ) : null}
      <ErrorText>{err}</ErrorText>
      <button className="btn-primary w-full" disabled={!order} onClick={payTest}>
        Payment करा
      </button>
    </div>
  );
}
