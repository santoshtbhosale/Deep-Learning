"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, friendlyError, setToken } from "@/lib/api";
import { ErrorText } from "@/components/ui";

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
      setError("पुढे जाण्यासाठी सहमती आवश्यक आहे.");
      return;
    }
    try {
      const res = await api<{ access_token: string }>("/api/auth/verify-otp", {
        method: "POST",
        body: JSON.stringify({ mobile, otp: digits.join(""), consent }),
      });
      setToken(res.access_token);
      router.push("/select-admission");
    } catch (e) {
      setError(friendlyError(e));
    }
  }

  async function resend() {
    try {
      const res = await api<{ dev_otp?: string }>("/api/auth/send-otp", { method: "POST", body: JSON.stringify({ mobile }) });
      if (res.dev_otp) setDev(res.dev_otp);
      setSeconds(60);
    } catch (e) {
      setError(friendlyError(e));
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="card max-w-md w-full p-8">
        <h1 className="text-3xl">OTP टाका</h1>
        <p className="text-cap-700 mt-2">XXXXXX{mobile.slice(-4)}</p>
        {dev ? (
          <p className="mt-3 text-sm bg-amber-50 border border-amber-200 rounded-lg p-2">
            TEST MODE OTP: <strong>{dev}</strong>
          </p>
        ) : null}
        <div className="flex gap-2 mt-6 justify-center">
          {digits.map((d, i) => (
            <input
              key={i}
              id={`otp-${i}`}
              className="w-11 h-14 text-center text-2xl border border-cap-200 rounded-xl"
              value={d}
              onChange={(e) => setAt(i, e.target.value)}
              maxLength={1}
              inputMode="numeric"
              aria-label={`OTP ${i + 1}`}
            />
          ))}
        </div>
        <label className="flex gap-2 mt-6 text-sm">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          माझ्या माहितीच्या आधारावर कॉलेज शोधण्यासाठी सहमती आहे. ही शिफारस हमी नाही.
        </label>
        <ErrorText>{error}</ErrorText>
        <button className="btn-primary w-full mt-6" onClick={verify} disabled={!consent || digits.join("").length < 6}>
          पुढे चला
        </button>
        <button className="btn-ghost w-full mt-3" disabled={seconds > 0} onClick={resend}>
          OTP पुन्हा पाठवा {seconds > 0 ? `(${seconds}s)` : ""}
        </button>
      </div>
    </div>
  );
}
