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
    <div className="min-h-screen p-4 max-w-3xl mx-auto py-12">
      <h1 className="text-4xl text-cap-950">प्रवेशाचा प्रकार निवडा</h1>
      <p className="mt-2 text-lg text-cap-800">तुम्हाला कोणत्या प्रवेशासाठी मदत हवी आहे?</p>
      <div className="grid gap-6 mt-8">
        <div className="card p-8">
          <h2 className="text-3xl">FE Engineering</h2>
          <p className="mt-2 text-lg">पहिले वर्ष B.E./B.Tech</p>
          <p className="mt-1 font-semibold">FE Engineering CAP Admission 2026–27</p>
          <button className="btn-primary mt-6 w-full" onClick={() => go("FE")}>
            FE निवडा
          </button>
        </div>
        <div className="card p-8">
          <h2 className="text-3xl">DSE Engineering</h2>
          <p className="mt-2 text-lg">Diploma नंतर थेट दुसऱ्या वर्षात प्रवेश</p>
          <p className="mt-1 font-semibold">DSE Engineering CAP Admission 2026–27</p>
          <button className="btn-primary mt-6 w-full" onClick={() => go("DSE")}>
            DSE निवडा
          </button>
        </div>
      </div>
    </div>
  );
}
