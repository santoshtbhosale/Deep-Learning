"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Home, School, ListOrdered, User, LogOut, Crown } from "lucide-react";
import { admissionLabel, api, clearSession, getAdmission, setAdmission, TAGLINE, type AdmissionType } from "@/lib/api";

const NAV = [
  { href: "/app/dashboard", label: "मुख्यपृष्ठ", icon: Home },
  { href: "/app/discover", label: "माझी कॉलेज", icon: School },
  { href: "/app/preference", label: "माझी Preference", icon: ListOrdered },
  { href: "/app/profile", label: "माझी माहिती", icon: User },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [admission, setAdm] = useState<AdmissionType>("FE");
  const [premium, setPremium] = useState(false);
  const [role, setRole] = useState("student");

  useEffect(() => {
    setAdm(getAdmission());
    api<{ premium: boolean; role: string }>("/api/auth/me")
      .then((u) => {
        setPremium(u.premium);
        setRole(u.role);
      })
      .catch(() => router.push("/login"));
  }, [router, path]);

  function changeAdmission(v: AdmissionType) {
    setAdmission(v);
    setAdm(v);
    router.push("/select-admission");
  }

  return (
    <div className="min-h-screen flex bg-cap-50">
      <aside className="hidden md:flex w-72 flex-col bg-cap-950 text-white">
        <div className="p-5 border-b border-white/10">
          <div className="text-2xl font-semibold tracking-wide">CAP AI</div>
          <div className="text-cap-200 text-sm mt-1 leading-snug">{TAGLINE}</div>
        </div>
        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAV.map((item) => {
            const active = path === item.href || (item.href !== "/app/dashboard" && path.startsWith(item.href));
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2 rounded-xl px-3 py-3 text-[16px] ${
                  active ? "bg-white text-cap-950" : "hover:bg-white/10"
                }`}
              >
                <Icon size={18} />
                <span className="flex-1">{item.label}</span>
              </Link>
            );
          })}
          <Link
            href="/app/premium"
            className={`flex items-center gap-2 rounded-xl px-3 py-3 ${
              path.startsWith("/app/premium") || path.startsWith("/app/payment") ? "bg-white text-cap-950" : "hover:bg-white/10"
            }`}
          >
            <Crown size={18} /> Premium
          </Link>
          {role === "admin" ? (
            <Link href="/admin" className="flex items-center gap-2 rounded-xl px-3 py-3 hover:bg-white/10">
              Admin Panel
            </Link>
          ) : null}
        </nav>
        <button
          className="m-3 flex items-center gap-2 rounded-xl px-3 py-3 hover:bg-white/10"
          onClick={() => {
            clearSession();
            router.push("/");
          }}
        >
          <LogOut size={16} /> Logout
        </button>
      </aside>
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-cap-200 px-4 py-3 flex flex-col gap-2">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="font-semibold text-base sm:text-lg leading-snug">{admissionLabel(admission)}</div>
              <label className="text-sm text-cap-800 block mt-1">
                प्रवेश प्रकार बदला
                <select
                  className="mt-1 w-full sm:w-auto sm:ml-2 border border-cap-200 rounded-lg px-2 py-2 bg-white"
                  value={admission}
                  onChange={(e) => changeAdmission(e.target.value as AdmissionType)}
                >
                  <option value="FE">FE Engineering</option>
                  <option value="DSE">DSE Engineering</option>
                </select>
              </label>
            </div>
            {premium ? (
              <span className="shrink-0 rounded-full bg-amber-100 text-amber-800 px-3 py-1 text-sm">Premium</span>
            ) : (
              <Link href="/app/premium" className="btn-primary text-sm px-4 py-2">
                Premium
              </Link>
            )}
          </div>
        </header>
        <main className="flex-1 p-4 md:p-8 pb-28 max-w-3xl w-full mx-auto">{children}</main>
        <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-cap-200 grid grid-cols-4 text-center text-xs py-2 z-30">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className={`py-1 ${path.startsWith(item.href) ? "text-cap-900 font-semibold" : "text-cap-700"}`}>
              <item.icon size={18} className="mx-auto mb-0.5" />
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
