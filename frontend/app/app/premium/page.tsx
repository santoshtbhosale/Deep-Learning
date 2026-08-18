"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { PageTitle } from "@/components/ui";

export default function PremiumPage() {
  const router = useRouter();
  const [plan, setPlan] = useState<any>(null);
  useEffect(() => {
    api("/api/premium/plan").then(setPlan);
  }, []);
  const price = plan?.amount_display || "₹299";
  const features = plan?.student_features || [
    "कॉलेजचा 1 ते 20 योग्य क्रम",
    "तुमच्या Branch आणि आवडीनुसार क्रम",
    "मागील वर्षाच्या Cutoff चा विचार",
    "CAP Round नुसार योग्य क्रम",
    "प्रत्येक कॉलेजसाठी सोपे कारण",
    "Final Preference List",
  ];
  return (
    <div className="max-w-xl space-y-4">
      <PageTitle
        title="तुमच्यासाठी कॉलेजचा योग्य क्रम हवा आहे?"
        subtitle="तुम्ही निवडलेल्या कॉलेजपैकी कोणते कॉलेज 1st, 2nd, 3rd ठेवावे हे AI तुमच्या माहितीच्या आधारावर सुचवेल."
      />
      <div className="text-5xl text-amber-700">{price}</div>
      <p className="text-lg">पूर्ण 2026–27 Admission Season</p>
      <p>One-time payment.</p>
      <ul className="space-y-2 text-lg">
        {features.map((f: string) => (
          <li key={f}>✓ {f}</li>
        ))}
      </ul>
      <button className="btn-primary w-full" onClick={() => router.push("/app/payment")}>
        {price} मध्ये योग्य क्रम मिळवा
      </button>
    </div>
  );
}
