"use client";

import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { useApp } from "@/shared/components/AppContext";

export function Footer() {
  const { lang } = useApp();
  const isBn = lang === "bn";

  return (
    <footer className="mt-20 border-t border-[var(--color-border)] bg-[var(--color-bg-elevated)]/80 no-print">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#00a3a8] to-[#f2b544] text-[#070d18]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <div className="text-base font-bold text-[var(--color-text-primary)]">
                {isBn ? "শ্রুতিসাথী (ShrutiSathi)" : "ShrutiSathi (শ্রুতিসাথী)"}
              </div>
              <div className="text-xs text-[var(--color-text-muted)]">
                Domain B — UN SDG 10: Reduced Inequalities (Target 10.2)
              </div>
            </div>
          </div>
          <p className="mt-4 max-w-md text-sm text-[var(--color-text-secondary)]">
            {isBn
              ? "নীতিমালা-সচেতন ও অ্যাক্সেসিবল পরীক্ষার শ্রুতিলিপিকার সমন্বয় প্ল্যাটফর্ম। সব ডেমো রেকর্ড সিন্থেটিক এবং শিক্ষামূলক প্রদর্শনের জন্য।"
              : "Policy-aware accessible examination support & scribe coordination platform. All demonstration records are synthetic."}
          </p>
          <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-medium text-amber-300">
            {isBn ? "DEMO DATA • সিমুলেটেড SMS/OTP ও খসড়া আবেদন" : "DEMO DATA • Simulated SMS/OTP & draft letters"}
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-[var(--color-text-primary)]">
            {isBn ? "প্ল্যাটফর্ম" : "Platform"}
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-[var(--color-text-secondary)]">
            <li><Link href="/examinee" className="hover:text-[var(--color-brand-primary)]">{isBn ? "পরীক্ষার্থী পোর্টাল" : "Examinee Portal"}</Link></li>
            <li><Link href="/scribe" className="hover:text-[var(--color-brand-primary)]">{isBn ? "শ্রুতিলিপিকার পোর্টাল" : "Scribe Portal"}</Link></li>
            <li><Link href="/authority" className="hover:text-[var(--color-brand-primary)]">{isBn ? "কর্তৃপক্ষ ড্যাশবোর্ড" : "Authority Dashboard"}</Link></li>
            <li><Link href="/roadmap" className="hover:text-[var(--color-brand-primary)]">{isBn ? "ভবিষ্যৎ রোডম্যাপ" : "Future Roadmap"}</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-[var(--color-text-primary)]">
            {isBn ? "স্বচ্ছতা ও ডক্স" : "Transparency & Docs"}
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-[var(--color-text-secondary)]">
            <li><Link href="/docs" className="hover:text-[var(--color-brand-primary)]">{isBn ? "ডকুমেন্টেশন (/docs)" : "Documentation (/docs)"}</Link></li>
            <li><Link href="/login" className="hover:text-[var(--color-brand-primary)]">{isBn ? "ডেমো অ্যাকাউন্ট লগইন" : "Demo Credentials Login"}</Link></li>
            <li><a href="https://dhakaeducationboard.gov.bd/data/20251222104111802906.pdf" target="_blank" rel="noreferrer" className="hover:text-[var(--color-brand-primary)]">{isBn ? "অফিসিয়াল নীতি ২০২৫ (PDF)" : "Official Policy 2025 (PDF)"}</a></li>
            <li><a href="https://sdgs.un.org/goals/goal10" target="_blank" rel="noreferrer" className="hover:text-[var(--color-brand-primary)]">UN SDG 10 / Target 10.2</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-[var(--color-border)] px-4 py-4 text-center text-xs text-[var(--color-text-muted)]">
        SEU CS SPARK 2026 Preliminary Round • Built from scratch with Next.js, Spring Boot &amp; PostgreSQL • No real personal data stored.
      </div>
    </footer>
  );
}
