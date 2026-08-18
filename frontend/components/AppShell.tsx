"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  User,
  School,
  ListOrdered,
  LineChart,
  Crown,
  GitCompare,
  ShieldAlert,
  Gamepad2,
  Move,
  Scale,
  FileText,
  Bookmark,
  HelpCircle,
  Settings,
  LogOut,
  Menu,
  Lock,
} from "lucide-react";
import { admissionLabel, api, clearSession, getAdmission, setAdmission, type AdmissionType } from "@/lib/api";

const NAV = [
  { href: "/app/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/app/profile", label: "My Profile", icon: User },
  { href: "/app/colleges", label: "Select Colleges", icon: School },
  { href: "/app/options", label: "My Options", icon: ListOrdered },
  { href: "/app/prediction", label: "Prediction Results", icon: LineChart },
  { href: "/app/recommended", label: "AI Recommended Order", icon: Crown, premium: true },
  { href: "/app/compare", label: "Compare Rounds", icon: GitCompare, premium: true },
  { href: "/app/risk", label: "Risk Analysis", icon: ShieldAlert },
  { href: "/app/simulator", label: "Decision Simulator", icon: Gamepad2, premium: true },
  { href: "/app/seat-movement", label: "Seat Movement", icon: Move, premium: true },
  { href: "/app/rules", label: "CAP Rules", icon: Scale },
  { href: "/app/alternatives", label: "My 20 vs Better 20", icon: ListOrdered, premium: true },
  { href: "/app/practice", label: "CAP Practice Mode", icon: Gamepad2, premium: true },
  { href: "/app/reports", label: "My Reports", icon: FileText, premium: true },
  { href: "/app/saved", label: "Saved Analyses", icon: Bookmark },
  { href: "/app/premium", label: "Upgrade to Premium", icon: Crown },
  { href: "/app/help", label: "Help & Support", icon: HelpCircle },
  { href: "/app/settings", label: "Settings", icon: Settings },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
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
          <div className="text-cap-200 text-sm mt-1">Admission Decision Simulator</div>
        </div>
        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAV.map((item) => {
            const active = path === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2 rounded-xl px-3 py-2 text-[15px] ${
                  active ? "bg-white text-cap-950" : "hover:bg-white/10"
                }`}
              >
                <Icon size={16} />
                <span className="flex-1">{item.label}</span>
                {item.premium && !premium ? <Lock size={14} /> : null}
              </Link>
            );
          })}
          {role === "admin" ? (
            <Link href="/admin" className="flex items-center gap-2 rounded-xl px-3 py-2 hover:bg-white/10">
              Admin Panel
            </Link>
          ) : null}
        </nav>
        <button
          className="m-3 flex items-center gap-2 rounded-xl px-3 py-2 hover:bg-white/10"
          onClick={() => {
            clearSession();
            router.push("/");
          }}
        >
          <LogOut size={16} /> Logout
        </button>
      </aside>
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-cap-200 px-4 py-3 flex flex-wrap items-center gap-3">
          <button className="md:hidden" onClick={() => setOpen((v) => !v)} aria-label="Menu">
            <Menu />
          </button>
          <div className="flex-1 min-w-[12rem]">
            <div className="text-sm text-cap-700">Current Admission</div>
            <div className="font-semibold text-sm sm:text-base">{admissionLabel(admission)}</div>
          </div>
          <label className="text-sm w-full sm:w-auto">
            Change Admission Type
            <select
              className="ml-0 sm:ml-2 mt-1 sm:mt-0 w-full sm:w-auto max-w-full border border-cap-200 rounded-lg px-2 py-1 bg-white"
              value={admission}
              onChange={(e) => changeAdmission(e.target.value as AdmissionType)}
            >
              <option value="FE">FE Engineering CAP Admission 2026–27</option>
              <option value="DSE">DSE Engineering CAP Admission 2026–27</option>
            </select>
          </label>
          {premium ? (
            <span className="hidden sm:inline rounded-full bg-amber-100 text-amber-800 px-3 py-1 text-sm">Premium</span>
          ) : (
            <Link href="/app/premium" className="hidden sm:inline btn-primary text-sm">
              Unlock Premium
            </Link>
          )}
        </header>
        {open ? (
          <div className="md:hidden bg-cap-950 text-white p-3 grid grid-cols-2 gap-2">
            {NAV.map((item) => (
              <Link key={item.href} href={item.href} onClick={() => setOpen(false)} className="text-sm py-2">
                {item.label}
              </Link>
            ))}
          </div>
        ) : null}
        <main className="flex-1 p-4 md:p-8 pb-24 max-w-6xl w-full mx-auto">{children}</main>
        <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-cap-200 grid grid-cols-4 text-center text-xs py-2">
          <Link href="/app/dashboard">Home</Link>
          <Link href="/app/colleges">Colleges</Link>
          <Link href="/app/prediction">Results</Link>
          <Link href="/app/premium">Premium</Link>
        </nav>
      </div>
    </div>
  );
}
