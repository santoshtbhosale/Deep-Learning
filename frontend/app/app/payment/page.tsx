"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

export default function PaymentPage() {
  const router = useRouter();
  const [order, setOrder] = useState<any>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    api("/api/premium/order", { method: "POST" }).then(setOrder).catch((e) => setErr(e.message));
  }, []);
  async function payTest() {
    try {
      await api("/api/premium/verify", {
        method: "POST",
        body: JSON.stringify({ order_id: order.order_id }),
      });
      router.push("/app/payment-success");
    } catch (e: any) {
      setErr(e.message);
    }
  }
  return (
    <div className="max-w-lg space-y-4">
      <h1 className="text-3xl">Payment</h1>
      <div className="card p-5">
        <div>CAP AI Premium</div>
        <div className="text-3xl mt-2">₹{order ? order.amount / 100 : "—"}</div>
        <p className="text-sm mt-2">UPI · Credit Card · Debit Card · Net Banking · Other gateway methods</p>
        <p className="text-sm mt-2">Card details are never stored on CAP AI servers. Premium activates only after server-side verification.</p>
      </div>
      {order?.test_mode ? (
        <p className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm">
          Payment TEST MODE. Razorpay live keys are not required. Click below to verify the existing server order.
        </p>
      ) : null}
      {err ? <p className="text-red-700">{err}</p> : null}
      <button className="btn-primary w-full" disabled={!order} onClick={payTest}>
        Pay securely
      </button>
    </div>
  );
}
