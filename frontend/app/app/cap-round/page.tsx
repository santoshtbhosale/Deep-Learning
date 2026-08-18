"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { friendlyError, saveAnalysis } from "@/lib/api";
import { ErrorText, PageTitle } from "@/components/ui";

export default function CapRound() {
  const router = useRouter();
  const [round, setRound] = useState(1);
  const [err, setErr] = useState("");

  async function next() {
    setErr("");
    try {
      await saveAnalysis({ cap_round: round, compare_all_rounds: false });
      router.push("/app/option-count");
    } catch (e) {
      setErr(friendlyError(e));
    }
  }

  return (
    <div className="max-w-xl space-y-4">
      <PageTitle title="CAP Round निवडा" subtitle="तुम्हाला कोणत्या CAP Round साठी कॉलेज पाहायची आहेत?" />
      {[1, 2, 3, 4].map((r) => (
        <button
          key={r}
          type="button"
          className={`card p-5 w-full text-left text-xl ${round === r ? "ring-2 ring-cap-700" : ""}`}
          onClick={() => setRound(r)}
        >
          CAP Round {r}
        </button>
      ))}
      <ErrorText>{err}</ErrorText>
      <button className="btn-primary w-full" onClick={next}>
        पुढे चला
      </button>
    </div>
  );
}
