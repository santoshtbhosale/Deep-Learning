"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { friendlyError, saveAnalysis } from "@/lib/api";
import { ErrorText, PageTitle } from "@/components/ui";

export default function OptionCount() {
  const router = useRouter();
  const [n, setN] = useState(20);
  const [custom, setCustom] = useState(false);
  const [err, setErr] = useState("");

  async function next() {
    setErr("");
    const count = Math.max(1, Math.min(80, n));
    try {
      await saveAnalysis({ max_options: count });
      router.push("/app/discover");
    } catch (e) {
      setErr(friendlyError(e));
    }
  }

  return (
    <div className="max-w-xl space-y-5">
      <PageTitle title="किती कॉलेज पाहिजेत?" subtitle="तुमच्यासाठी आम्ही तेवढी कॉलेज शोधू." />
      <div className="grid grid-cols-2 gap-3">
        {[10, 20, 30, 40].map((x) => (
          <button
            key={x}
            className={`card py-8 text-3xl font-semibold ${!custom && n === x ? "ring-2 ring-cap-700" : ""}`}
            onClick={() => {
              setCustom(false);
              setN(x);
            }}
          >
            {x}
          </button>
        ))}
      </div>
      <button
        className={`card w-full py-5 text-xl ${custom ? "ring-2 ring-cap-700" : ""}`}
        onClick={() => setCustom(true)}
      >
        इतर संख्या
      </button>
      {custom ? (
        <input
          type="number"
          min={1}
          max={80}
          className="w-full border rounded-xl px-3 py-3 text-xl"
          value={n}
          onChange={(e) => setN(Number(e.target.value))}
        />
      ) : null}
      <p className="text-lg text-cap-800">तुमच्यासाठी {n} कॉलेज शोधू.</p>
      <ErrorText>{err}</ErrorText>
      <button className="btn-primary w-full text-lg" onClick={next}>
        कॉलेज शोधा
      </button>
    </div>
  );
}
