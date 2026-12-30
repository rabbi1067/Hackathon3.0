"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowUp,
  ExternalLink,
  GitBranch,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { useApp } from "@/shared/components/AppContext";

export function Footer() {
  const pathname = usePathname();
  const { lang } = useApp();
  const isBn = lang === "bn";
  const [apiUp, setApiUp] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/actuator/health", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { status?: string } | null) => {
        if (active) setApiUp(json?.status === "UP");
      })
      .catch(() => {
        if (active) setApiUp(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Keep dashboard routes distraction-free (sidebar handles navigation).
  if (
    pathname.startsWith("/examinee") ||
    pathname.startsWith("/scribe") ||
    pathname.startsWith("/authority") ||
    pathname.startsWith("/profile") ||
    pathname.startsWith("/settings") ||
    pathname.startsWith("/docs") ||
    pathname.startsWith("/roadmap")
  ) {
    return null;
  }

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer
      aria-label={isBn ? "সাইট ফুটার" : "Site footer"}
      className="mt-20 border-t border-[var(--color-sidebar-border)] bg-[var(--color-sidebar-bg)] text-[var(--color-sidebar-text)] no-print"
    >
      {/* Top CTA / Trust strip */}
      <div className="border-b border-[var(--color-sidebar-border)]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-6 sm:px-6">
          <div className="max-w-xl">
            <p className="text-base font-bold text-white">
              {isBn
                ? "পরীক্ষায় সমান সুযোগ — নীতিমালা, নিরাপত্তা ও মানবিক যাচাইয়ের ভিত্তিতে।"
                : "Equal access in examinations — backed by policy rules, safeguarding & human oversight."}
            </p>
            <p className="mt-0.5 text-xs text-slate-400">
              {isBn
                ? "AI কখনো চূড়ান্ত অনুমোদন দেয় না; প্রতিটি সিদ্ধান্ত অডিটযোগ্য এবং মানুষের মাধ্যমে নেওয়া হয়।"
                : "AI assists only; every eligibility rule is deterministic and every approval is human-audited."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200"
              role="status"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  apiUp === true
                    ? "bg-emerald-400"
                    : apiUp === false
                      ? "bg-amber-400"
                      : "bg-slate-400"
                }`}
              />
              <span>
                {apiUp === true
                  ? isBn ? "API সচল (UP)" : "API Operational"
                  : apiUp === false
                    ? isBn ? "API অফলাইন" : "API Offline"
                    : isBn ? "স্ট্যাটাস যাচাই..." : "Checking API"}
              </span>
            </span>
            <Link href="/login" className="btn-primary rounded-full px-4 py-1.5 text-xs">
              {isBn ? "ডেমো পোর্টাল খুলুন" : "Try Live Demo"}
            </Link>
          </div>
        </div>
      </div>

      {/* Main 4-column structured footer */}
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-12">
        {/* Brand column */}
        <div className="space-y-4 lg:col-span-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0e5c45] text-[#f5b82e] shadow-sm">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <div className="text-base font-bold text-white">
                {isBn ? "শ্রুতিসাথী (ShrutiSathi)" : "ShrutiSathi (শ্রুতিসাথী)"}
              </div>
              <div className="text-[11px] font-medium text-[#86d8a6]">
                Domain B • UN SDG 10, Target 10.2
              </div>
            </div>
          </div>

          <p className="max-w-sm text-sm leading-relaxed text-slate-300">
            {isBn
              ? "দৃষ্টিপ্রতিবন্ধী ও লেখা-সংক্রান্ত বাধার সম্মুখীন পরীক্ষার্থীদের জন্য নীতিমালা-সচেতন শ্রুতিলিপিকার সমন্বয়, ব্যাকআপ সুরক্ষা ও অডিটযোগ্য প্রস্তুতি প্ল্যাটফর্ম।"
              : "Policy-aware examination support, scribe matching, safeguarding, and auditable readiness coordination platform for Bangladesh."}
          </p>

          <div className="flex flex-wrap gap-2 pt-1">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-[11px] font-semibold text-amber-300">
              <Lock className="h-3 w-3" aria-hidden="true" />
              {isBn ? "সিন্থেটিক DEMO DATA" : "Synthetic DEMO DATA"}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#86d8a6]/30 bg-[#86d8a6]/10 px-2.5 py-1 text-[11px] font-semibold text-[#86d8a6]">
              {isBn ? "WCAG 2.2 AA লক্ষ্য করে বানানো" : "Designed towards WCAG 2.2 AA"}
            </span>
          </div>
        </div>

        {/* Platform */}
        <div className="lg:col-span-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-white">
            {isBn ? "প্ল্যাটফর্ম" : "Platform"}
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link href="/" className="transition hover:text-white">{isBn ? "হোম" : "Home"}</Link></li>
            <li><Link href="/examinee" className="transition hover:text-white">{isBn ? "পরীক্ষার্থী ড্যাশবোর্ড" : "Examinee Dashboard"}</Link></li>
            <li><Link href="/scribe" className="transition hover:text-white">{isBn ? "শ্রুতিলিপিকার পোর্টাল" : "Scribe Portal"}</Link></li>
            <li><Link href="/authority" className="transition hover:text-white">{isBn ? "কর্তৃপক্ষ কনসোল" : "Authority Console"}</Link></li>
            <li><Link href="/login" className="transition hover:text-white">{isBn ? "ডেমো লগইন" : "Demo Login"}</Link></li>
          </ul>
        </div>

        {/* Standards & Policy */}
        <div className="lg:col-span-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-white">
            {isBn ? "নীতিমালা ও মানদণ্ড" : "Policy & Standards"}
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <a
                href="https://dhakaeducationboard.gov.bd/data/20251222104111802906.pdf"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 transition hover:text-white"
              >
                <span>{isBn ? "অফিসিয়াল স্রাইব নীতি ২০২৫" : "Bangladesh Scribe Policy 2025"}</span>
                <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
              </a>
            </li>
            <li>
              <a
                href="https://sdgs.un.org/goals/goal10"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 transition hover:text-white"
              >
                <span>UN SDG 10 / Target 10.2</span>
                <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
              </a>
            </li>
            <li>
              <a
                href="https://www.w3.org/TR/WCAG22/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 transition hover:text-white"
              >
                <span>W3C WCAG 2.2 AA</span>
                <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
              </a>
            </li>
            <li>
              <Link href="/docs" className="transition hover:text-white">
                {isBn ? "ডকুমেন্টেশন ও AI ঘোষণা (/docs)" : "Technical Docs & AI Disclosure"}
              </Link>
            </li>
          </ul>
        </div>

        {/* Engineering & Transparency */}
        <div className="lg:col-span-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-white">
            {isBn ? "ইঞ্জিনিয়ারিং ও স্বচ্ছতা" : "Engineering & Transparency"}
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link href="/roadmap" className="transition hover:text-white">{isBn ? "ShomotaSetu ভবিষ্যৎ রোডম্যাপ" : "ShomotaSetu Future Roadmap"}</Link></li>
            <li>
              <a
                href="https://github.com/rabbi1067/Hackathon3.0"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 transition hover:text-white"
              >
                <GitBranch className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
                <span>GitHub • Hackathon3.0</span>
                <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
              </a>
            </li>
            <li className="pt-1 text-xs text-slate-400">
              {isBn
                ? "স্ট্যাক: Next.js 15 • Spring Boot 3.4 • Java 21 • PostgreSQL"
                : "Stack: Next.js 15 • Spring Boot 3.4 • Java 21 • PostgreSQL"}
            </li>
            <li className="text-xs text-slate-400">
              {isBn
                ? "পলিসি ভার্সন: 2025.1-BD • সিমুলেটেড SMS/OTP"
                : "Policy: 2025.1-BD • Simulated SMS/OTP"}
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom legal / attribution strip */}
      <div className="border-t border-[var(--color-sidebar-border)] bg-black/20">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs text-slate-400 sm:px-6">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>© 2026 ShrutiSathi (by ShomotaSetu)</span>
            <span className="hidden sm:inline">•</span>
            <span>SEU CS SPARK 2026 Preliminary Round</span>
            <span className="hidden sm:inline">•</span>
            <span>{isBn ? "কোনো রিয়েল ব্যক্তিগত তথ্য সংরক্ষিত নয়" : "No real personal data stored"}</span>
          </div>

          <button
            type="button"
            onClick={scrollToTop}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1 font-semibold text-slate-200 transition hover:border-teal-400 hover:text-white"
            aria-label={isBn ? "উপরে ফিরে যান" : "Back to top"}
          >
            <span>{isBn ? "উপরে" : "Top"}</span>
            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </footer>
  );
}
