"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { saveAnalysis } from "@/lib/api";

export default function OptionCount() {
  const router = useRouter();
  const [n, setN] = useState(20);
  const [err, setErr] = useState("");
  async function next() {
    setErr("");
    try {
      await saveAnalysis({ max_options: n });
      router.push("/app/colleges");
    } catch (e: any) {
      setErr(e.message);
    }
  }
  return (
    <div className="max-w-xl space-y-4">
      <h1 className="text-3xl">How many College + Branch options do you want to select?</h1>
      <div className="grid grid-cols-5 gap-2">
        {[10, 20, 30, 40, 50].map((x) => (
          <button key={x} className={`card py-4 ${n === x ? "ring-2 ring-cap-700" : ""}`} onClick={() => setN(x)}>
            {x}
          </button>
        ))}
      </div>
      {err ? <p className="text-red-700">{err}</p> : null}
      <button className="btn-primary" onClick={next}>
        Continue
      </button>
    </div>
  );
}
