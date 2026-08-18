"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import Link from "next/link";

export default function Privacy() {
  const [data, setData] = useState<any>(null);
  useEffect(() => {
    api("/api/legal/privacy").then(setData);
  }, []);
  return (
    <main className="max-w-3xl mx-auto p-6 whitespace-pre-wrap">
      <Link href="/" className="underline">
        Home
      </Link>
      <h1 className="text-3xl mt-4">{data?.title}</h1>
      <p className="mt-4">{data?.body}</p>
    </main>
  );
}
