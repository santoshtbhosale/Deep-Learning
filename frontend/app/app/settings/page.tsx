"use client";

import { api, clearSession } from "@/lib/api";
import { useRouter } from "next/navigation";
import { PageTitle } from "@/components/ui";

export default function SettingsPage() {
  const router = useRouter();
  async function del() {
    if (!confirm("खाते काढायचे आहे का?")) return;
    await api("/api/auth/delete-account", { method: "POST" });
    clearSession();
    router.push("/");
  }
  return (
    <div className="space-y-4 max-w-lg">
      <PageTitle title="माझी माहिती / Settings" subtitle="खाते आणि गोपनीयता." />
      <button className="btn-ghost w-full" onClick={() => router.push("/app/profile")}>
        माहिती बदला
      </button>
      <button className="btn-ghost w-full" onClick={() => router.push("/select-admission")}>
        प्रवेश प्रकार बदला
      </button>
      <button className="btn-ghost text-red-800 border-red-200 w-full" onClick={del}>
        खाते काढा
      </button>
    </div>
  );
}
