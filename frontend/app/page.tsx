"use client";

import Link from "next/link";
import { TAGLINE } from "@/lib/api";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_#ddd6fe,_#fff_45%)]">
      <header className="max-w-3xl mx-auto px-4 py-6 flex items-center justify-between">
        <div>
          <div className="text-3xl font-semibold text-cap-950">CAP AI</div>
        </div>
        <Link href="/login" className="btn-ghost">
          Login
        </Link>
      </header>
      <main className="max-w-3xl mx-auto px-4 py-10">
        <h1 className="text-5xl md:text-6xl text-cap-950">CAP AI</h1>
        <p className="mt-4 text-2xl text-cap-900 leading-snug">{TAGLINE}</p>
        <p className="mt-5 text-lg text-cap-800 leading-relaxed">
          तुमचे गुण, Branch, Category आणि CAP Round लक्षात घेऊन तुमच्यासाठी योग्य कॉलेज शोधा आणि कॉलेजचा योग्य क्रम ठरवा.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row gap-3">
          <Link href="/login" className="btn-primary text-lg">
            सुरुवात करा
          </Link>
          <Link href="/login" className="btn-ghost text-lg">
            Login
          </Link>
        </div>
        <div className="grid gap-4 mt-12">
          {[
            "तुमच्यासाठी योग्य कॉलेज शोधा",
            "मागील वर्षाचा Cutoff पहा",
            "AI कडून कॉलेजचा योग्य क्रम ठरवा",
          ].map((t) => (
            <div key={t} className="card p-5">
              <div className="text-xl font-semibold">{t}</div>
            </div>
          ))}
        </div>
        <p className="mt-10 text-sm text-cap-800">
          CAP AI हे स्वतंत्र मार्गदर्शन आहे. ही अधिकृत CET Cell किंवा शासकीय वेबसाइट नाही.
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
