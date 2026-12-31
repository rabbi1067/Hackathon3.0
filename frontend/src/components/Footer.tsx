"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUp,
  ExternalLink,
  GitBranch,
} from "lucide-react";
import { useApp } from "@/shared/components/AppContext";
import { BrandLogo } from "@/components/BrandLogo";

export function Footer() {
  const pathname = usePathname();
  const { lang, user } = useApp();
  const isBn = lang === "bn";

  // Keep dashboard routes distraction-free (sidebar handles navigation).
  if (
    pathname.startsWith("/examinee") ||
    pathname.startsWith("/scribe") ||
    pathname.startsWith("/authority") ||
    pathname.startsWith("/profile") ||
    pathname.startsWith("/settings") ||
    pathname.startsWith("/support") ||
    pathname.startsWith("/docs") ||
    (pathname.startsWith("/features") && !!user)
  ) {
    return null;
  }

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer
      aria-label={isBn ? "সাইট ফুটার" : "Site footer"}
      className="mt-12 border-t border-[var(--color-sidebar-border)] bg-[var(--color-sidebar-bg)] pb-20 text-[var(--color-sidebar-text)] no-print lg:mt-20 lg:pb-0"
    >
      {/* Compact Mobile/Tablet Footer (< lg) */}
      <div className="mx-auto max-w-7xl space-y-4 px-4 py-6 sm:px-6 lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <BrandLogo size={32} />
            <div>
              <div className="text-sm font-bold text-white">{isBn ? "শ্রুতিসাথী" : "ShrutiSathi"}</div>
              <div className="text-[10px] font-medium text-[#86d8a6]">SDG 10 · Target 10.2</div>
            </div>
          </div>
          <button
            type="button"
            onClick={scrollToTop}
            className="inline-flex items-center gap-1 rounded-full border border-white/15 px-3 py-1 text-[11px] font-semibold text-slate-200 transition hover:border-white/40 hover:text-white"
            aria-label={isBn ? "উপরে ফিরে যান" : "Back to top"}
          >
            <ArrowUp className="h-3 w-3" aria-hidden="true" />
            <span>{isBn ? "উপরে" : "Top"}</span>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 text-xs font-medium text-slate-300">
          <Link href="/features" className="rounded-lg bg-white/5 px-3 py-2 text-center transition hover:bg-white/10 hover:text-white">{isBn ? "টুলস" : "Tools"}</Link>
          <Link href="/docs" className="rounded-lg bg-white/5 px-3 py-2 text-center transition hover:bg-white/10 hover:text-white">{isBn ? "ডক্স" : "Docs"}</Link>
          <a href="https://github.com/rabbi1067/Hackathon3.0" target="_blank" rel="noreferrer" className="rounded-lg bg-white/5 px-3 py-2 text-center transition hover:bg-white/10 hover:text-white">GitHub</a>
        </div>

        <div className="flex items-center justify-between border-t border-white/10 pt-3 text-[11px] text-slate-400">
          <span>© 2026 ShrutiSathi</span>
          <span>SEU CS SPARK 2026</span>
        </div>
      </div>

      {/* Clean Desktop Footer (lg+) */}
      <div className="mx-auto hidden max-w-7xl gap-12 px-6 py-12 lg:grid lg:grid-cols-12">
        {/* Brand column */}
        <div className="space-y-3.5 lg:col-span-5">
          <div className="flex items-center gap-3">
            <BrandLogo size={38} />
            <div>
              <div className="text-base font-bold text-white">
                {isBn ? "শ্রুতিসাথী" : "ShrutiSathi"}
              </div>
              <div className="text-[11px] font-medium text-[#86d8a6]">
                UN SDG 10 · Target 10.2
              </div>
            </div>
          </div>

          <p className="max-w-sm text-sm leading-relaxed text-slate-300">
            {isBn
              ? "পরীক্ষার্থীদের জন্য নীতিমালা-ভিত্তিক শ্রুতিলেখক সমন্বয়, ব্যাকআপ সুরক্ষা ও প্রস্তুতি প্ল্যাটফর্ম।"
              : "Policy-aware scribe matching, backup coordination, and accessible exam readiness."}
          </p>
        </div>

        {/* Platform */}
        <div className="lg:col-span-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            {isBn ? "প্ল্যাটফর্ম" : "Platform"}
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
            <li><Link href="/" className="transition hover:text-white">{isBn ? "হোম" : "Home"}</Link></li>
            <li><Link href="/#steps" className="transition hover:text-white">{isBn ? "কীভাবে কাজ করে" : "How it works"}</Link></li>
            <li><Link href="/#policy-simulator" className="transition hover:text-white">{isBn ? "যোগ্যতা যাচাই" : "Eligibility"}</Link></li>
            <li><Link href="/features" className="transition hover:text-white">{isBn ? "টুলস" : "Tools"}</Link></li>
          </ul>
        </div>

        {/* Resources */}
        <div className="lg:col-span-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            {isBn ? "নীতিমালা ও রিসোর্স" : "Resources"}
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
            <li>
              <a
                href="https://dhakaeducationboard.gov.bd/data/20251222104111802906.pdf"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 transition hover:text-white"
              >
                <span>{isBn ? "স্রাইব নীতিমালা ২০২৫" : "Scribe Policy 2025"}</span>
                <ExternalLink className="h-3 w-3 opacity-60" aria-hidden="true" />
              </a>
            </li>
            <li>
              <a
                href="https://sdgs.un.org/goals/goal10"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 transition hover:text-white"
              >
                <span>UN SDG 10</span>
                <ExternalLink className="h-3 w-3 opacity-60" aria-hidden="true" />
              </a>
            </li>
            <li>
              <Link href="/docs" className="transition hover:text-white">
                {isBn ? "ডকুমেন্টেশন" : "Documentation"}
              </Link>
            </li>
          </ul>
        </div>

        {/* Access / Source */}
        <div className="lg:col-span-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            {isBn ? "লিংক" : "Access"}
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
            <li>
              <Link href="/login" className="transition hover:text-white">
                {isBn ? "সাইন ইন" : "Sign in"}
              </Link>
            </li>
            <li>
              <a
                href="https://github.com/rabbi1067/Hackathon3.0"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 transition hover:text-white"
              >
                <GitBranch className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />
                <span>GitHub</span>
                <ExternalLink className="h-3 w-3 opacity-60" aria-hidden="true" />
              </a>
            </li>
          </ul>
        </div>
      </div>

      {/* Minimal Bottom Bar (Desktop lg+) */}
      <div className="hidden border-t border-[var(--color-sidebar-border)] bg-black/15 lg:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-4 text-xs text-slate-400">
          <span>© 2026 ShrutiSathi · SEU CS SPARK 2026</span>
          <button
            type="button"
            onClick={scrollToTop}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1 font-medium text-slate-300 transition hover:border-white/40 hover:text-white"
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
