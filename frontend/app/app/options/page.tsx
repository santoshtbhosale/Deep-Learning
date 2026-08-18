"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function RedirectOptions() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/app/preference");
  }, [router]);
  return null;
}
