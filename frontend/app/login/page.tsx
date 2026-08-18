"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api, friendlyError } from "@/lib/api";
import { ErrorText } from "@/components/ui";

export default function LoginPage() {
  const router = useRouter();
  const [mobile, setMobile] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function send() {
    setError("");
    setLoading(true);
    try {
      const res = await api<{ test_mode: boolean; dev_otp?: string }>("/api/auth/send-otp", {
        method: "POST",
        body: JSON.stringify({ mobile }),
      });
      sessionStorage.setItem("capai_mobile", mobile);
      if (res.dev_otp) sessionStorage.setItem("capai_dev_otp", res.dev_otp);
      router.push("/otp");
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="card max-w-md w-full p-8">
        <h1 className="text-3xl text-cap-950">Login करा</h1>
        <p className="text-cap-800 mt-2">तुमच्या Mobile Number ने Login करा</p>
        <label className="block mt-6">
          Mobile Number
          <input
            className="mt-1 w-full border border-cap-200 rounded-xl px-3 py-3"
            inputMode="numeric"
            maxLength={10}
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            placeholder="10 अंकी Mobile Number"
          />
        </label>
        <ErrorText>{error}</ErrorText>
        <button className="btn-primary w-full mt-6" onClick={send} disabled={loading || mobile.length < 10}>
          {loading ? "पाठवत आहोत…" : "OTP पाठवा"}
        </button>
        <p className="text-sm mt-4 text-cap-700">
          पुढे जाऊन तुम्ही{" "}
          <Link href="/terms" className="underline">
            Terms
          </Link>{" "}
          आणि{" "}
          <Link href="/privacy" className="underline">
            Privacy Policy
          </Link>{" "}
          मान्य करता.
        </p>
        <Link href="/" className="block mt-4 text-sm underline">
          मागे जा
        </Link>
      </div>
    </div>
  );
}
