"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, setToken } from "@/lib/api";

export default function OtpPage() {
  const router = useRouter();
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [seconds, setSeconds] = useState(60);
  const [error, setError] = useState("");
  const [consent, setConsent] = useState(true);
  const [dev, setDev] = useState<string | null>(null);
  const [mobile, setMobile] = useState("");

  useEffect(() => {
    setMobile(sessionStorage.getItem("capai_mobile") || "");
    setDev(sessionStorage.getItem("capai_dev_otp"));
    const t = setInterval(() => setSeconds((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, []);

  function setAt(i: number, v: string) {
    const next = [...digits];
    next[i] = v.replace(/\D/g, "").slice(-1);
    setDigits(next);
    if (next[i] && i < 5) {
      const el = document.getElementById(`otp-${i + 1}`) as HTMLInputElement | null;
      el?.focus();
    }
  }

  async function verify() {
    setError("");
    if (!consent) {
      setError("Consent is required to continue.");
      return;
    }
    try {
      const res = await api<{ access_token: string }>("/api/auth/verify-otp", {
        method: "POST",
        body: JSON.stringify({ mobile, otp: digits.join(""), consent }),
      });
      setToken(res.access_token);
      router.push("/select-admission");
    } catch (e: any) {
      setError(e.message);
    }
  }

  async function resend() {
    try {
      const res = await api<{ dev_otp?: string }>("/api/auth/send-otp", { method: "POST", body: JSON.stringify({ mobile }) });
      if (res.dev_otp) setDev(res.dev_otp);
      setSeconds(60);
    } catch (e: any) {
      setError(e.message);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="card max-w-md w-full p-8">
        <h1 className="text-3xl">Enter 6-digit OTP</h1>
        <p className="text-cap-700 mt-2">Sent to XXXXXX{mobile.slice(-4)}</p>
        {dev ? (
          <p className="mt-3 text-sm bg-amber-50 border border-amber-200 rounded-lg p-2">
            TEST MODE OTP (development only): <strong>{dev}</strong>. Production uses an SMS provider; OTP is never hardcoded.
          </p>
        ) : null}
        <div className="flex gap-2 mt-6 justify-center">
          {digits.map((d, i) => (
            <input
              key={i}
              id={`otp-${i}`}
              className="w-12 h-14 text-center text-2xl border border-cap-200 rounded-xl"
              value={d}
              onChange={(e) => setAt(i, e.target.value)}
              maxLength={1}
              inputMode="numeric"
              aria-label={`OTP digit ${i + 1}`}
            />
          ))}
        </div>
        <label className="flex gap-2 mt-6 text-sm">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />I consent to processing
          of my admission profile for generating estimates. I understand predictions are not guarantees.
        </label>
        {error ? <p className="text-red-700 mt-3">{error}</p> : null}
        <button className="btn-primary w-full mt-6" onClick={verify} disabled={!consent || digits.join("").length < 6}>
          Verify & Continue
        </button>
        <button className="btn-ghost w-full mt-3" disabled={seconds > 0} onClick={resend}>
          Resend OTP {seconds > 0 ? `(${seconds}s)` : ""}
        </button>
      </div>
    </div>
  );
}
