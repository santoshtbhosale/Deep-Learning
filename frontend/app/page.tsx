"use client";

import Link from "next/link";
import { Shield, Lock, Database, Sparkles } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_#ddd6fe,_#fff_45%)]">
      <header className="max-w-6xl mx-auto px-4 py-6 flex items-center justify-between">
        <div>
          <div className="text-3xl font-semibold text-cap-950">CAP AI</div>
          <div className="text-cap-700">AI-Powered Admission Decision Simulator</div>
        </div>
        <div className="flex gap-2">
          <Link href="/login" className="btn-ghost">
            Login
          </Link>
          <Link href="/login" className="btn-primary">
            Get Started
          </Link>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 py-10">
        <p className="text-sm uppercase tracking-[0.2em] text-cap-700">Admission Decision Simulator</p>
        <h1 className="text-4xl md:text-6xl text-cap-950 mt-3 max-w-4xl leading-tight">
          You choose the colleges. We help you make the smarter CAP decision.
        </h1>
        <p className="mt-5 text-xl text-cap-900/80 max-w-3xl">
          You choose the colleges. CAP AI helps you understand, compare and prioritize them.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/login" className="btn-primary">
            Get Started
          </Link>
          <Link href="/login" className="btn-ghost">
            Login
          </Link>
        </div>
        <div className="grid md:grid-cols-3 gap-4 mt-12">
          {[
            ["FE Engineering", "First Year B.E./B.Tech — 4-year CAP 2026–27"],
            ["DSE Engineering", "Direct Second Year — separate engine and cutoffs"],
            ["CAP-wise analysis", "Round 1 to Round 4, independently modelled"],
            ["AI prediction", "Estimates from historical data — never a guarantee"],
            ["Option-form analysis", "Risk score for the list you actually select"],
            ["Preference ranking", "Weighted order you can still rearrange"],
            ["Decision simulator", "Dream, balanced and safe strategies"],
          ].map(([t, d]) => (
            <div key={t} className="card p-5">
              <div className="text-lg font-semibold">{t}</div>
              <p className="text-cap-800/80 mt-1">{d}</p>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-10">
          {[
            [Shield, "Secure"],
            [Lock, "Privacy First"],
            [Database, "Historical CAP Data"],
            [Sparkles, "AI-Powered Analysis"],
          ].map(([Icon, label]) => (
            <div key={String(label)} className="card p-4 flex items-center gap-2 justify-center">
              {/* @ts-expect-error lucide */}
              <Icon size={18} /> {label}
            </div>
          ))}
        </div>
        <p className="mt-10 text-sm text-cap-800 max-w-3xl">
          CAP AI is an independent admission guidance platform. It is not an official Government or CET Cell application.
        </p>
        <div className="mt-6 flex gap-4 text-sm">
          <Link href="/privacy" className="underline">
            Privacy Policy
          </Link>
          <Link href="/terms" className="underline">
            Terms & Conditions
          </Link>
        </div>
      </main>
    </div>
  );
}
