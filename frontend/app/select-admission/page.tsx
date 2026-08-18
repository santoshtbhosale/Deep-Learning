"use client";

import { useRouter } from "next/navigation";
import { setAdmission } from "@/lib/api";

export default function SelectAdmission() {
  const router = useRouter();
  function go(type: "FE" | "DSE") {
    setAdmission(type);
    router.push("/app/profile");
  }
  return (
    <div className="min-h-screen p-4 max-w-5xl mx-auto py-12">
      <h1 className="text-4xl text-cap-950">Select Admission Type</h1>
      <p className="mt-2 text-cap-800">FE and DSE use completely separate prediction engines and cutoff datasets.</p>
      <div className="grid md:grid-cols-2 gap-6 mt-8">
        <div className="card p-8">
          <h2 className="text-3xl">FE Engineering</h2>
          <p className="mt-2">First Year B.E./B.Tech</p>
          <p className="mt-1 font-semibold">FE Engineering CAP Admission 2026–27</p>
          <button className="btn-primary mt-6" onClick={() => go("FE")}>
            Continue with FE
          </button>
        </div>
        <div className="card p-8">
          <h2 className="text-3xl">DSE Engineering</h2>
          <p className="mt-2">Direct Second Year B.E./B.Tech</p>
          <p className="mt-1 font-semibold">DSE Engineering CAP Admission 2026–27</p>
          <button className="btn-primary mt-6" onClick={() => go("DSE")}>
            Continue with DSE
          </button>
        </div>
      </div>
    </div>
  );
}
