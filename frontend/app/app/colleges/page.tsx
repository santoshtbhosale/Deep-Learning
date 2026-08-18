"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function RedirectColleges() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/app/discover");
  }, [router]);
  return null;
}
