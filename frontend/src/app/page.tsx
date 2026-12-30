"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  FileText,
  Lock,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
  XCircle,
} from "lucide-react";
import { useApp } from "@/shared/components/AppContext";
import { AccessibleImage } from "@/shared/components/AccessibleImage";
import { Reveal } from "@/components/Reveal";
import { apiRequest } from "@/shared/lib/api";

interface SimResult {
  outcome: string;
  reasonCode: string;
  policyVersion: string;
  ruleStatus: string;
  maxAllowedScribeGrade: number | null;
  extraTimeMinutes: number;
  explanationBn: string;
  explanationEn: string;
}

export default function HomePage() {
  const { lang } = useApp();
  const isBn = lang === "bn";

  const [examLevel, setExamLevel] = useState("SSC");
  const [grade, setGrade] = useState(9);
  const [duration, setDuration] = useState(180);
  const [simResult, setSimResult] = useState<SimResult | null>(null);
  const [simLoading, setSimLoading] = useState(false);

  const runSimulation = async (lvl = examLevel, gr = grade, dur = duration) => {
    setSimLoading(true);
    try {
      const res = await apiRequest<SimResult>("/api/v1/policies/simulate", {
        method: "POST",
        body: JSON.stringify({ examLevel: lvl, candidateGradeLevel: gr, examDurationMinutes: dur }),
      });
      setSimResult(res);
    } catch {
      setSimResult(null);
    } finally {
      setSimLoading(false);
    }
  };

  useEffect(() => {
    void runSimulation("SSC", 9, 180);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const features = [
    {
      icon: Scale,
      titleBn: "ভার্সনকৃত পলিসি ইঞ্জিন (২০২৫)",
      titleEn: "Versioned Policy Engine (2025)",
      descBn: "অন্ধভাবে গ্রেড-১ নয়; SSC Annex অনুযায়ী ক্লাস ৮ সর্বোচ্চ সীমা, অতিরিক্ত সময় (১৫ মি./ঘণ্টা, সর্বনিম্ন ১০ মি.) ও কারণ-কোডসহ ব্যাখ্যা।",
      descEn: "Uses configurable annex mappings (SSC max Class 8), 15 min/hr extra time (min 10 min), and reason-coded results.",
      accent: "text-teal-300",
    },
    {
      icon: Users,
      titleBn: "প্রাইমারি + ব্যাকআপ ও কনকারেন্সি সুরক্ষা",
      titleEn: "Primary + Backup Atomic Coordination",
      descBn: "প্রাইমারি শ্রুতিলিপিকার প্রত্যাহার করলে ব্যাকআপ যাচাই করে অ্যাটমিকভাবে প্রমোট করা হয়; ওভারল্যাপিং বুকিং ব্লক থাকে।",
      descEn: "If a primary scribe withdraws, an eligible backup is atomically promoted with conflict-safe checks.",
      accent: "text-cyan-300",
    },
    {
      icon: ShieldAlert,
      titleBn: "প্রাইভেসি-সেফ ইমার্জেন্সি SOS লিংক",
      titleEn: "Privacy-Safe Emergency SOS Link",
      descBn: "পাবলিক SOS লিংকে পরীক্ষার্থীর নাম, ফোন বা সার্টিফিকেট প্রকাশ হয় না—শুধু ওপেক টোকেন ও ন্যূনতম তথ্য।",
      descEn: "Public SOS links expose zero PII — no examinee name, phone, disability record, or certificate.",
      accent: "text-amber-300",
    },
    {
      icon: CalendarClock,
      titleBn: "৭-দিনের প্রস্তুতি ট্র্যাকার",
      titleEn: "7-Day Readiness Tracker",
      descBn: "ম্যাচিং, সম্মতি, অনুশীলন সাক্ষাৎ, খসড়া আবেদন ও কেন্দ্র অবহিতকরণের অভ্যন্তরীণ মাইলস্টোন ও স্ট্যাটাস।",
      descEn: "Internal readiness target tracking nominations, safeguarding, practice meetings, draft letters, and centre notice.",
      accent: "text-emerald-300",
    },
    {
      icon: FileText,
      titleBn: "বাংলা প্রিন্ট-রেডি খসড়া আবেদন",
      titleEn: "Printable Bangla Application Draft",
      descBn: "অতিরিক্ত সময়ের সঠিক হিসাবসহ প্রিন্ট-রেডি বাংলা আবেদনপত্র (যুক্তবর্ণ-নিরাপদ HTML প্রিন্ট ভিউ)।",
      descEn: "Clean @media print Bangla application draft with accurate extra-time calculation and clear draft disclaimer.",
      accent: "text-sky-300",
    },
    {
      icon: Lock,
      titleBn: "RBAC, BOLA ও অডিট ট্রেইল",
      titleEn: "RBAC, BOLA & Redacted Audit Trail",
      descBn: "HttpOnly সেশন কুকি, সার্ভার-সাইড ওনারশিপ চেক, রেট লিমিট এবং কর্তৃপক্ষের প্রতিটি সিদ্ধান্তের অডিট রেকর্ড।",
      descEn: "HttpOnly session cookies, server-side ownership checks, rate limiting, and audited human authority decisions.",
      accent: "text-violet-300",
    },
  ];

  return (
    <div className="space-y-20 pb-8">
      {/* Hero Section */}
      <section className="grid items-center gap-10 pt-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-500/10 px-3.5 py-1.5 text-xs font-semibold text-teal-300">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isBn ? "Domain B • UN SDG 10 (Target 10.2)" : "Domain B • UN SDG 10 (Target 10.2)"}</span>
          </div>

          <h1 className="text-4xl font-bold leading-tight tracking-tight text-[var(--color-text-primary)] sm:text-5xl">
            {isBn ? (
              <>
                পরীক্ষায় সমান সুযোগ, <span className="gradient-text">নীতিমালা-সচেতন</span> শ্রুতিলিপিকার সমন্বয়
              </>
            ) : (
              <>
                Policy-Aware <span className="gradient-text">Accessible Exam</span> &amp; Scribe Coordination
              </>
            )}
          </h1>

          <p className="max-w-xl text-lg text-[var(--color-text-secondary)]">
            {isBn
              ? "শ্রুতিসাথী দৃষ্টিপ্রতিবন্ধী ও লেখা-সংক্রান্ত বাধার সম্মুখীন পরীক্ষার্থীদের জন্য যাচাইকৃত শ্রুতিলিপিকার খোঁজা, প্রাইমারি+ব্যাকআপ সমন্বয়, সেফগার্ডিং সম্মতি, ৭-দিনের প্রস্তুতি ট্র্যাকার এবং বাংলা খসড়া আবেদন তৈরির একটি নিরাপদ প্ল্যাটফর্ম।"
              : "ShrutiSathi connects examinees with verified scribes using versioned policy rules, primary + backup atomic allocation, safeguarding workflows, a 7-day readiness tracker, and printable Bangla application drafts."}
          </p>

          <div className="flex flex-wrap gap-3">
            <Link href="/login" className="btn-primary">
              <span>{isBn ? "ডেমো অ্যাকাউন্ট দিয়ে শুরু করুন" : "Launch Demo Portal"}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a href="#policy-simulator" className="btn-secondary">
              <Scale className="h-4 w-4" aria-hidden="true" />
              <span>{isBn ? "পলিসি সিমুলেটর দেখুন" : "Try Policy Simulator"}</span>
            </a>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className="glass-card p-3.5 text-center">
              <div className="text-xl font-bold text-teal-300">2025.1</div>
              <div className="text-[11px] text-[var(--color-text-muted)]">{isBn ? "পলিসি ভার্সন" : "Policy Version"}</div>
            </div>
            <div className="glass-card p-3.5 text-center">
              <div className="text-xl font-bold text-amber-300">15m/hr</div>
              <div className="text-[11px] text-[var(--color-text-muted)]">{isBn ? "অতিরিক্ত সময়" : "Extra Time Rule"}</div>
            </div>
            <div className="glass-card p-3.5 text-center">
              <div className="text-xl font-bold text-cyan-300">WCAG</div>
              <div className="text-[11px] text-[var(--color-text-muted)]">{isBn ? "2.2 AA লক্ষ্য" : "2.2 AA Target"}</div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="glass-card relative overflow-hidden p-3">
            <AccessibleImage
              assetKey="heroExamSupport"
              lang={lang}
              priority
              className="aspect-video w-full rounded-xl object-cover"
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)]/80 px-4 py-2.5 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-teal-300">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                {isBn ? "AI শুধু সহায়ক — চূড়ান্ত সিদ্ধান্ত কর্তৃপক্ষের" : "AI assists • Humans decide approvals"}
              </span>
              <span className="rounded-full bg-amber-400/15 px-2.5 py-0.5 font-semibold text-amber-300">
                DEMO DATA
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Live Policy Simulator */}
      <Reveal>
        <section id="policy-simulator" className="glass-card scroll-mt-24 p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-teal-300">
                {isBn ? "লাইভ ডিটারমিনিস্টিক ইঞ্জিন" : "Live Deterministic Engine"}
              </span>
              <h2 className="mt-1 text-2xl font-bold text-[var(--color-text-primary)] sm:text-3xl">
                {isBn ? "পলিসি যোগ্যতা ও অতিরিক্ত সময় সিমুলেটর" : "Policy Eligibility & Extra-Time Simulator"}
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm text-[var(--color-text-secondary)]">
                {isBn
                  ? "সরাসরি Spring Boot ব্যাকএন্ড API (/api/v1/policies/simulate) থেকে যাচাই করুন। যেমন SSC-তে ক্লাস ৯ বাতিল হবে, ক্লাস ৮ বৈধ হবে।"
                  : "Directly calls Spring Boot (/api/v1/policies/simulate). Try SSC + Class 9 (rejected) vs Class 8 (eligible), or 30 min (minimum 10 min rule)."}
              </p>
            </div>
            <span className="rounded-full border border-teal-400/30 bg-teal-500/10 px-3 py-1 text-xs font-semibold text-teal-300">
              SOLID Strategy Pattern
            </span>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <div className="grid gap-4 sm:grid-cols-3 lg:col-span-7">
              <div>
                <label htmlFor="sim-level" className="mb-1.5 block text-sm font-semibold">
                  {isBn ? "পরীক্ষার স্তর" : "Exam Level"}
                </label>
                <select
                  id="sim-level"
                  value={examLevel}
                  onChange={(e) => {
                    setExamLevel(e.target.value);
                    void runSimulation(e.target.value, grade, duration);
                  }}
                  className="input-field"
                >
                  <option value="SSC">SSC (Annex Max: Class 8)</option>
                  <option value="HSC">HSC (Demo Max: Class 10)</option>
                  <option value="JSC">JSC (Demo Max: Class 6)</option>
                  <option value="UNIVERSITY">UNIVERSITY (Authority Review)</option>
                </select>
              </div>
              <div>
                <label htmlFor="sim-grade" className="mb-1.5 block text-sm font-semibold">
                  {isBn ? "শ্রুতিলিপিকারের ক্লাস" : "Scribe Grade"}
                </label>
                <input
                  id="sim-grade"
                  type="number"
                  min={1}
                  max={16}
                  value={grade}
                  onChange={(e) => {
                    const g = Number(e.target.value);
                    setGrade(g);
                    void runSimulation(examLevel, g, duration);
                  }}
                  className="input-field"
                />
              </div>
              <div>
                <label htmlFor="sim-duration" className="mb-1.5 block text-sm font-semibold">
                  {isBn ? "পরীক্ষার সময় (মিনিট)" : "Exam Duration (min)"}
                </label>
                <input
                  id="sim-duration"
                  type="number"
                  min={15}
                  max={360}
                  step={15}
                  value={duration}
                  onChange={(e) => {
                    const d = Number(e.target.value);
                    setDuration(d);
                    void runSimulation(examLevel, grade, d);
                  }}
                  className="input-field"
                />
              </div>
              <div className="flex flex-wrap gap-2 sm:col-span-3">
                <button type="button" onClick={() => { setExamLevel("SSC"); setGrade(9); setDuration(180); void runSimulation("SSC", 9, 180); }} className="btn-secondary text-xs">
                  SSC + Class 9 (Reject Test)
                </button>
                <button type="button" onClick={() => { setExamLevel("SSC"); setGrade(8); setDuration(180); void runSimulation("SSC", 8, 180); }} className="btn-secondary text-xs">
                  SSC + Class 8 (Eligible Test)
                </button>
                <button type="button" onClick={() => { setExamLevel("SSC"); setGrade(8); setDuration(30); void runSimulation("SSC", 8, 30); }} className="btn-secondary text-xs">
                  30 min Exam (Min 10m Rule)
                </button>
              </div>
            </div>

            <div className="lg:col-span-5" aria-live="polite">
              {simLoading ? (
                <div className="flex h-full items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-6 text-sm text-[var(--color-text-muted)]">
                  {isBn ? "ব্যাকএন্ড থেকে যাচাই হচ্ছে..." : "Evaluating policy rule..."}
                </div>
              ) : simResult ? (
                <div
                  className={`rounded-xl border p-5 ${
                    simResult.outcome === "ELIGIBLE"
                      ? "border-emerald-400/40 bg-emerald-500/10"
                      : simResult.outcome === "REJECTED"
                        ? "border-red-400/40 bg-red-500/10"
                        : "border-amber-400/40 bg-amber-500/10"
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold">
                    {simResult.outcome === "ELIGIBLE" && <CheckCircle2 className="h-5 w-5 text-emerald-400" />}
                    {simResult.outcome === "REJECTED" && <XCircle className="h-5 w-5 text-red-400" />}
                    {simResult.outcome === "NEEDS_AUTHORITY_REVIEW" && <ShieldAlert className="h-5 w-5 text-amber-400" />}
                    <span>{simResult.outcome}</span>
                    <span className="ml-auto rounded-full bg-black/25 px-2.5 py-0.5 text-xs font-medium">
                      {simResult.policyVersion}
                    </span>
                  </div>
                  <p className="mt-2.5 text-sm text-[var(--color-text-primary)]">
                    {isBn ? simResult.explanationBn : simResult.explanationEn}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2 text-xs">
                    <span className="rounded-lg bg-black/20 px-2.5 py-1 font-semibold">
                      {isBn ? `অতিরিক্ত সময়: +${simResult.extraTimeMinutes} মিনিট` : `Extra Time: +${simResult.extraTimeMinutes} min`}
                    </span>
                    <span className="rounded-lg bg-black/20 px-2.5 py-1">
                      {simResult.reasonCode}
                    </span>
                    <span className="rounded-lg bg-black/20 px-2.5 py-1">
                      {simResult.ruleStatus}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-5 text-sm text-amber-200">
                  {isBn
                    ? "ব্যাকএন্ড API চালু হলে এখানে লাইভ পলিসি রেজাল্ট দেখা যাবে।"
                    : "Start the Spring Boot API on localhost:8080 to see live policy evaluation."}
                </div>
              )}
            </div>
          </div>
        </section>
      </Reveal>

      {/* Core MVP Capabilities */}
      <Reveal>
        <section className="space-y-6">
          <div className="text-center">
            <h2 className="text-3xl font-bold text-[var(--color-text-primary)]">
              {isBn ? "কেন শ্রুতিসাথী আলাদা?" : "Engineered for Trust, Safety & Inclusion"}
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-sm text-[var(--color-text-secondary)]">
              {isBn
                ? "শুধু একটি ডিরেক্টরি নয় — সম্পূর্ণ নীতিমালা, সেফগার্ডিং, ব্যাকআপ প্রমোশন ও অডিটযোগ্য ওয়ার্কফ্লো।"
                : "Not a generic listing app — a policy-driven, auditable coordination system from request to exam-day readiness."}
            </p>
          </div>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <article key={f.titleEn} className="glass-card p-6 hover:-translate-y-1">
                  <div className={`mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] ${f.accent}`}>
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-lg font-bold text-[var(--color-text-primary)]">
                    {isBn ? f.titleBn : f.titleEn}
                  </h3>
                  <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
                    {isBn ? f.descBn : f.descEn}
                  </p>
                </article>
              );
            })}
          </div>
        </section>
      </Reveal>

      {/* Trust & Safeguarding visual band */}
      <Reveal>
        <section className="glass-card grid items-center gap-8 overflow-hidden p-6 sm:p-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <AccessibleImage
              assetKey="trustSafeguarding"
              lang={lang}
              className="mx-auto aspect-square max-h-72 w-auto rounded-2xl object-cover"
            />
          </div>
          <div className="space-y-4 lg:col-span-7">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-300">
              {isBn ? "নিরাপত্তা ও স্বচ্ছতা" : "Privacy & Safeguarding by Design"}
            </span>
            <h2 className="text-2xl font-bold sm:text-3xl">
              {isBn ? "ডেমো ও বাস্তবতার মধ্যে স্পষ্ট পার্থক্য" : "Honest Scope. Zero Simulated Claims."}
            </h2>
            <p className="text-sm text-[var(--color-text-secondary)]">
              {isBn
                ? "প্রতিটি অপ্রাপ্তবয়স্ক শ্রুতিলিপিকারের জন্য হ্যাশকৃত টোকেন-ভিত্তিক অভিভাবক সম্মতি এবং চ্যাপেরন ট্যাগিং ওয়ার্কফ্লো রাখা হয়েছে (ডেমোতে সিমুলেটেড SMS স্পষ্টভাবে লেবেল করা)। তৈরি আবেদনপত্র শুধু খসড়া — চূড়ান্ত অনুমোদন সর্বদা পরীক্ষা কর্তৃপক্ষ দেয়।"
                : "Minor scribes trigger a hashed token-based guardian acknowledgement workflow with adult supervisor tagging (simulated SMS clearly labeled in demo). Generated letters are printable drafts — never official government certificates."}
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link href="/docs" className="btn-primary">
                {isBn ? "সম্পূর্ণ আর্কিটেকচার ও /docs দেখুন" : "Explore /docs & Architecture"}
              </Link>
              <Link href="/roadmap" className="btn-secondary">
                {isBn ? "ShomotaSetu রোডম্যাপ" : "ShomotaSetu Roadmap"}
              </Link>
            </div>
          </div>
        </section>
      </Reveal>
    </div>
  );
}
