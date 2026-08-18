"use client";

import { api, clearSession } from "@/lib/api";
import { useRouter } from "next/navigation";

export default function SettingsPage() {
  const router = useRouter();
  async function del() {
    if (!confirm("Delete your account and personal identifiers?")) return;
    await api("/api/auth/delete-account", { method: "POST" });
    clearSession();
    router.push("/");
  }
  return (
    <div className="space-y-4 max-w-lg">
      <h1 className="text-3xl">Settings</h1>
      <p>Data retention: analyses are kept while your account is active. You may request deletion at any time.</p>
      <button className="btn-ghost text-red-800 border-red-200" onClick={del}>
        Delete my account
      </button>
    </div>
  );
}
