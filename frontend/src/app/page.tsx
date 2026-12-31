"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Clock,
  FilePenLine,
  GraduationCap,
  Lock,
  RefreshCw,
  ShieldCheck,
  UsersRound,
  XCircle,
} from "lucide-react";
import { useApp } from "@/shared/components/AppContext";
import { StoriesCarousel, type StoryItem } from "@/components/StoriesCarousel";
import { apiRequest } from "@/shared/lib/api";

type Result = {
  outcome: string;
  ruleStatus?: string;
  extraTimeMinutes: number;
  extraTimeStatus?: string;
  explanationBn: string;
  explanationEn: string;
};

type OverviewStats = {
  demoRequestsTracked: number;
  demoScribesAvailable: number;
  approved: number;
};

export default function HomePage() {
  const { lang, user } = useApp();
  const t = (bn: string, en: string) => (lang === "bn" ? bn : en);
  const [result, setResult] = useState<Result | null>(null);
  const [checked, setChecked] = useState<{ level: string; grade: number; duration: number } | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [stories, setStories] = useState<StoryItem[]>([]);

  useEffect(() => {
    apiRequest<OverviewStats>("/api/v1/public/overview")
      .then(setStats)
      .catch(() => setStats(null));
    apiRequest<StoryItem[]>("/api/v1/public/stories")
      .then((list) => setStories(Array.isArray(list) ? list : []))
      .catch(() => setStories([]));
  }, []);

  const dashboard =
    user?.role === "SCRIBE"
      ? "/scribe"
      : user?.role === "EXAMINEE"
        ? "/examinee"
        : "/authority";

  const steps = [
    {
      Icon: FilePenLine,
      num: "01",
      title: t("আবেদন করুন", "Request support"),
      copy: t(
        "বিষয়, পরীক্ষার সময়, কেন্দ্র ও প্রয়োজনীয় সহায়তার তথ্য দিন।",
        "Enter your subject, exam schedule, centre and accommodation needs."
      ),
    },
    {
      Icon: UsersRound,
      num: "02",
      title: t("শ্রুতিলেখক বাছুন", "Choose primary & backup"),
      copy: t(
        "নীতিমালা অনুযায়ী যোগ্য তালিকা দেখে মূল ও বিকল্প শ্রুতিলেখক নির্বাচন করুন।",
        "Compare policy-checked candidates and nominate both primary and backup scribes."
      ),
    },
    {
      Icon: ClipboardCheck,
      num: "03",
      title: t("প্রস্তুতি শেষ করুন", "Confirm & get ready"),
      copy: t(
        "সম্মতি, কর্তৃপক্ষের অনুমোদন, কেন্দ্রের বার্তা ও বাংলা খসড়া এক জায়গায় দেখুন।",
        "Track guardian consent, authority decisions, centre notice and printable drafts."
      ),
    },
  ];

  const pillars = [
    {
      Icon: ShieldCheck,
      title: t("২০২৫ নীতিমালা ইঞ্জিন", "Policy 2025 Engine"),
      copy: t("স্তরভিত্তিক যোগ্যতা যাচাই (SSC → সর্বোচ্চ শ্রেণি ৮) ও অতিরিক্ত সময় হিসাব।", "Level-specific eligibility rules (SSC max Class 8) and policy-based extra-time math."),
    },
    {
      Icon: RefreshCw,
      title: t("অটো ব্যাকআপ সুরক্ষা", "Atomic Backup Swap"),
      copy: t("মূল শ্রুতিলেখক সরে গেলে কনফ্লিক্ট চেক করে বিকল্প স্বয়ংক্রিয়ভাবে দায়িত্ব নেয়।", "Primary withdrawal safely promotes the backup scribe without double-booking."),
    },
    {
      Icon: Lock,
      title: t("গোপনীয়তা ও নিরাপদ লগ", "Privacy & Audit Log"),
      copy: t("রোল-ভিত্তিক প্রবেশাধিকার ও অডিটযোগ্য ইতিহাস — প্রত্যেকে শুধু নিজের প্রয়োজনীয় তথ্য দেখেন।", "Role-scoped access with an auditable activity trail protecting sensitive records."),
    },
    {
      Icon: Clock,
      title: t("জিরো-PII জরুরি SOS", "Zero-PII SOS Link"),
      copy: t("ব্যক্তিগত তথ্য গোপন রেখেই জরুরি স্বেচ্ছাসেবক খোঁজার পাবলিক লিংক।", "Shareable emergency link revealing only exam level, subject and area."),
    },
  ];

  return (
    <div className="space-y-16 py-6 sm:space-y-24 sm:py-10">
      {/* HERO */}
      <section className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="space-y-6 lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--color-brand-primary)]">
            <GraduationCap className="h-4 w-4" aria-hidden="true" />
            <span>{t("পরীক্ষায় সহায়তা", "Exam support")}</span>
          </div>

          <h1 className="text-4xl font-extrabold leading-[1.32] tracking-tight text-[var(--color-text-primary)] sm:text-5xl lg:text-[3.4rem]">
            {t("আপনার কথা,", "Your words,")}
            <br />
            <span className="text-[var(--color-brand-primary)]">
              {t("সাথীর কলম।", "a helping hand.")}
            </span>
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-[var(--color-text-secondary)] sm:text-lg">
            {t(
              "পরীক্ষার জন্য উপযুক্ত শ্রুতিলেখক খুঁজুন। আবেদন, অনুমোদন আর জরুরি বিকল্পের ব্যবস্থা করুন এক জায়গায়।",
              "Find a scribe for your exam. Manage your application, approvals and backup in one place."
            )}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link className="btn-primary px-6 py-3 text-sm" href={user ? dashboard : "/login"}>
              <span>{user ? t("ড্যাশবোর্ড খুলুন", "Open dashboard") : t("শ্রুতিলেখক খুঁজুন", "Find a scribe")}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href={user?"/#policy-simulator":"/login?join=scribe"} className="btn-secondary px-6 py-3 text-sm">
              {user?t("যোগ্যতা যাচাই","Check eligibility"):t("শ্রুতিলেখক হোন","Become a scribe")}
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs font-medium text-[var(--color-text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--color-success)]" />
              {t("বিকল্প শ্রুতিলেখকের সুবিধা", "Backup scribe support")}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--color-success)]" />
              {t("বাংলা ও English", "Bangla & English")}
            </span>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-3xl border border-[var(--color-border-strong)] bg-[var(--color-surface)] p-2 shadow-[var(--shadow-elevated)]">
            <Image
              priority
              unoptimized
              src="/brand/exam.webp"
              width={1536}
              height={1024}
              className="h-auto w-full rounded-2xl object-cover"
              alt={t(
                "পরীক্ষার্থী উত্তর বলছেন আর পাশের শ্রুতিলেখক লিখছেন",
                "A visually impaired student dictating answers to a scribe on campus"
              )}
            />
          </div>
        </div>
      </section>

      {/* UNIFIED MODERN IMPACT BAND (replaces redundant 4-box strip + wordy ~500k paragraph) */}
      <section id="impact" aria-label={t("কেন এই প্ল্যাটফর্ম দরকার", "Why this platform matters")} className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--color-brand-primary)]">
              <span className="h-px w-5 bg-[var(--color-brand-primary)]" aria-hidden="true" />
              <span>{t("কেন জরুরি", "Why it matters")}</span>
            </div>
            <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
              {t("সবার জন্য সমান পরীক্ষার সুযোগ", "Equal exam access, built on policy")}
            </h2>
          </div>
          {stats && (stats.demoRequestsTracked > 0 || stats.demoScribesAvailable > 0) && (
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-3.5 py-1.5 text-[11px] font-semibold text-[var(--color-text-secondary)]">
              <span className="h-2 w-2 rounded-full bg-[var(--color-success)]" aria-hidden="true" />
              <span>{t("সক্রিয় আবেদন", "Tracked")}: <strong className="text-[var(--color-text-primary)]">{stats.demoRequestsTracked}</strong></span>
              <span className="opacity-40">•</span>
              <span>{t("শ্রুতিলেখক", "Scribes")}: <strong className="text-[var(--color-text-primary)]">{stats.demoScribesAvailable}</strong></span>
              <span className="opacity-40">•</span>
              <span>Policy 2025.1</span>
            </div>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="saas-card flex items-start gap-4 border-t-2 border-t-[var(--color-brand-primary)] p-5 transition hover:-translate-y-0.5">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--color-success-bg)] text-[var(--color-brand-primary)]">
              <UsersRound className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-2xl font-extrabold tracking-tight text-[var(--color-text-primary)]">
                {stats ? stats.demoRequestsTracked + stats.demoScribesAvailable + stats.approved : "—"}
                <span className="ml-2 align-middle text-xs font-semibold text-[var(--color-brand-primary)]">{t("লাইভ কার্যক্রম", "live activity")}</span>
              </div>
              <p className="mt-0.5 text-xs font-medium text-[var(--color-text-secondary)]">
                {stats
                  ? t(
                      `আবেদন ${stats.demoRequestsTracked} · শ্রুতিলেখক ${stats.demoScribesAvailable} · অনুমোদিত ${stats.approved}`,
                      `Requests ${stats.demoRequestsTracked} · Scribes ${stats.demoScribesAvailable} · Approved ${stats.approved}`
                    )
                  : t("লাইভ তথ্য লোড হচ্ছে…", "Loading live counts…")}
              </p>
              {stats && stats.demoRequestsTracked + stats.demoScribesAvailable + stats.approved > 0 && (
                <div className="mt-2 flex h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-bg-elevated)]" aria-hidden="true">
                  <span className="bg-[var(--color-brand-primary)]" style={{ width: `${(stats.demoRequestsTracked / (stats.demoRequestsTracked + stats.demoScribesAvailable + stats.approved)) * 100}%` }} />
                  <span className="bg-[var(--color-brand-accent)]" style={{ width: `${(stats.demoScribesAvailable / (stats.demoRequestsTracked + stats.demoScribesAvailable + stats.approved)) * 100}%` }} />
                  <span className="bg-[var(--color-success)]" style={{ width: `${(stats.approved / (stats.demoRequestsTracked + stats.demoScribesAvailable + stats.approved)) * 100}%` }} />
                </div>
              )}
            </div>
          </div>

          <div className="saas-card flex items-start gap-4 border-t-2 border-t-[var(--color-brand-accent)] p-5 transition hover:-translate-y-0.5">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--color-warning-bg)] text-[var(--color-warning)]">
              <GraduationCap className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <div className="text-2xl font-extrabold tracking-tight text-[var(--color-text-primary)]">{t("সর্বোচ্চ ক্লাস ৮", "Class 8 Max")}</div>
              <p className="mt-0.5 text-xs font-medium text-[var(--color-text-secondary)]">
                {t("SSC শ্রুতিলেখকের নির্ধারিত যোগ্যতা (২০২৫)", "Official SSC scribe eligibility ceiling")}
              </p>
            </div>
          </div>

          <div className="saas-card flex items-start gap-4 border-t-2 border-t-[var(--color-success)] p-5 transition hover:-translate-y-0.5">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--color-success-bg)] text-[var(--color-success)]">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <div className="text-2xl font-extrabold tracking-tight text-[var(--color-text-primary)]">{t("+১৫ মি. / ঘণ্টা", "+15 min / hr")}</div>
              <p className="mt-0.5 text-xs font-medium text-[var(--color-text-secondary)]">
                {t("সর্বনিম্ন ১০ মিনিট অতিরিক্ত সময়", "Minimum 10 minutes extra time")}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SUCCESS STORIES (DB-backed spotlight auto-carousel, Admin-managed) */}
      <StoriesCarousel stories={stories} />

      {/* HOW IT WORKS */}
      <section id="steps" className="space-y-6">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {t("কীভাবে কাজ করে", "How it works")}
          </h2>
          <p className="mt-1.5 text-sm text-[var(--color-text-secondary)]">
            {t(
              "তিনটি সহজ ধাপে আবেদন থেকে শুরু করে অনুমোদন ও ব্যাকআপ সুরক্ষা।",
              "Three clear steps from examination request to verified backup readiness."
            )}
          </p>
        </div>

        <ol className="grid gap-5 md:grid-cols-3">
          {steps.map(({ Icon, num, title, copy }) => (
            <li key={num} className="saas-card flex flex-col justify-between p-6">
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--color-success-bg)] text-[var(--color-brand-primary)]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-2xl font-bold text-[var(--color-text-muted)]">
                    {num}
                  </span>
                </div>
                <h3 className="mt-5 text-lg font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                  {copy}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* PLATFORM PILLARS */}
      <section className="space-y-6">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {t("আপনার সহায়তায় যা আছে", "Support you can use")}
          </h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {pillars.map(({ Icon, title, copy }) => (
            <article key={title} className="saas-card p-5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--color-bg-elevated)] text-[var(--color-brand-accent)]">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <h3 className="mt-3.5 text-sm font-bold">{title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--color-text-secondary)]">{copy}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ELIGIBILITY CHECKER */}
      <section id="policy-simulator" className="saas-card grid gap-8 p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
        <div className="space-y-3 lg:col-span-5">
          <span className="status-badge status-warning text-[11px]">
            {t("তাৎক্ষণিক যাচাই", "Live Simulator")}
          </span>
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {t("যোগ্যতা ও অতিরিক্ত সময় যাচাই", "Check eligibility & extra time")}
          </h2>
          <p className="text-sm leading-relaxed text-[var(--color-text-secondary)]">
            {t(
              "শ্রুতিলেখকের শ্রেণি ও পরীক্ষার সময় দিয়ে প্রাথমিক ধারণা নিন। চূড়ান্ত অনুমোদন সর্বদা পরীক্ষা কর্তৃপক্ষের।",
              "Test grade eligibility rules and extra-time calculations (15 min/hr, minimum 10 min) against the 2025 demo policy."
            )}
          </p>
        </div>

        <form
          className="lg:col-span-7"
          onChange={() => {
            setResult(null);
            setError(false);
          }}
          onSubmit={async (e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            setChecked({
              level: String(data.get("level") ?? ""),
              grade: Number(data.get("grade")),
              duration: Number(data.get("duration")),
            });
            setCopied(false);
            setBusy(true);
            setError(false);
            try {
              setResult(
                await apiRequest<Result>("/api/v1/policies/simulate", {
                  method: "POST",
                  body: JSON.stringify({
                    examLevel: data.get("level"),
                    candidateGradeLevel: Number(data.get("grade")),
                    examDurationMinutes: Number(data.get("duration")),
                  }),
                })
              );
            } catch {
              setError(true);
            } finally {
              setBusy(false);
            }
          }}
        >
          <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-3">
            <label className="text-xs font-semibold text-[var(--color-text-secondary)]">
              {t("পরীক্ষার স্তর", "Exam level")}
              <select name="level" className="input-field mt-1.5">
                <option>SSC</option>
                <option>HSC</option>
                <option>JSC</option>
                <option>UNIVERSITY</option>
              </select>
            </label>
            <label className="text-xs font-semibold text-[var(--color-text-secondary)]">
              {t("শ্রুতিলেখকের শ্রেণি", "Scribe grade")}
              <input name="grade" type="number" min={1} max={16} defaultValue={8} required className="input-field mt-1.5" />
            </label>
            <label className="text-xs font-semibold text-[var(--color-text-secondary)]">
              {t("সময় (মিনিট)", "Duration (min)")}
              <input name="duration" type="number" min={15} max={600} defaultValue={180} required className="input-field mt-1.5" />
            </label>
            <button type="submit" className="btn-primary py-2.5 sm:col-span-3">
              {busy ? "Checking…" : t("ফলাফল দেখুন", "Check Eligibility")}
            </button>
          </fieldset>

          <div role="status" className="mt-4">
            {error && (
              <div className="rounded-xl border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] p-3.5 text-xs font-semibold text-[var(--color-danger)]">
                {t("সার্ভারের সাথে সংযোগ হয়নি। আবার চেষ্টা করুন।", "Could not reach policy engine. Please try again.")}
              </div>
            )}
            {result && (
              <div
                className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 text-sm ${
                  result.outcome === "REJECTED"
                    ? "border-[var(--color-danger-border)] bg-[var(--color-danger-bg)]"
                    : result.outcome === "ELIGIBLE"
                      ? "border-[var(--color-success-border)] bg-[var(--color-success-bg)]"
                      : "border-[var(--color-warning-border)] bg-[var(--color-warning-bg)]"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {result.outcome === "REJECTED" ? (
                    <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-danger)]" />
                  ) : result.outcome === "ELIGIBLE" ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-success)]" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-warning)]" />
                  )}
                  <div>
                    <div className="font-bold">{t(result.explanationBn, result.explanationEn)}</div>
                    <div className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
                      {t("ফলাফল", "Outcome")}: {result.outcome}
                      {result.extraTimeStatus ? ` · ${result.extraTimeStatus.replaceAll("_", " ")}` : ""}
                    </div>
                  </div>
                </div>
                <span className={`status-badge font-mono text-xs ${
                  result.outcome === "ELIGIBLE"
                    ? "status-success"
                    : result.outcome === "REJECTED"
                      ? "status-danger"
                      : "status-warning"
                }`}>
                  {result.extraTimeStatus === "PENDING_AUTHORITY_REVIEW"
                    ? t("যাচাই সাপেক্ষ", "Pending review")
                    : `+${result.extraTimeMinutes} ${t("মিনিট", "min")}`}
                </span>
                <button
                  type="button"
                  className="btn-secondary px-3 py-1.5 text-xs"
                  onClick={async () => {
                    const pending = result.extraTimeStatus === "PENDING_AUTHORITY_REVIEW";
                    const total =
                      checked && !pending ? checked.duration + result.extraTimeMinutes : null;
                    const summary = [
                      "ShrutiSathi eligibility summary / শ্রুতিসাথী যোগ্যতা সারাংশ",
                      checked
                        ? `Exam level / পরীক্ষার স্তর: ${checked.level} · Scribe grade / শ্রুতিলেখকের শ্রেণি: ${checked.grade} · Duration / সময়: ${checked.duration} min`
                        : "",
                      `Outcome / ফলাফল: ${result.outcome}${result.extraTimeStatus ? ` (${result.extraTimeStatus.replaceAll("_", " ")})` : ""}`,
                      result.explanationEn,
                      result.explanationBn,
                      pending
                        ? "Extra time / অতিরিক্ত সময়: pending authority review / কর্তৃপক্ষের যাচাই সাপেক্ষ"
                        : `Extra time / অতিরিক্ত সময়: +${result.extraTimeMinutes} min${total !== null ? ` · Total / মোট: ${total} min` : ""}`,
                      "Demo policy check — final decision by exam authority / ডেমো নীতি যাচাই — চূড়ান্ত সিদ্ধান্ত পরীক্ষা কর্তৃপক্ষের",
                    ]
                      .filter(Boolean)
                      .join("\n");
                    try {
                      await navigator.clipboard.writeText(summary);
                    } catch {
                      const ta = document.createElement("textarea");
                      ta.value = summary;
                      document.body.appendChild(ta);
                      ta.select();
                      try {
                        document.execCommand("copy");
                      } catch {
                        /* clipboard unavailable */
                      }
                      ta.remove();
                    }
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }}
                >
                  {copied ? "Copied ✓" : t("সারাংশ কপি করুন", "Copy summary")}
                </button>
              </div>
            )}
          </div>
        </form>
      </section>

      {/* FAQ */}
      <section id="help" className="space-y-5">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
          {t("সাধারণ প্রশ্ন", "Frequently asked questions")}
        </h2>
        <div className="divide-y divide-[var(--color-border)] overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]">
          {[
            [
              t("কীভাবে শুরু করব?", "How do I get started?"),
              t("লগইন করে নতুন আবেদন খুলুন অথবা আগের আবেদন দেখুন।", "Sign in and create or manage an exam request."),
            ],
            [
              t("শ্রুতিলেখক সরে গেলে কী করব?", "What happens if my primary scribe withdraws?"),
              t("ব্যাকআপ শ্রুতিলেখক প্রস্তুত থাকলে স্বয়ংক্রিয়ভাবে দায়িত্ব নেয়। না থাকলে জিরো-PII জরুরি লিংক তৈরি করা যায়।", "Your verified backup is automatically promoted if free; otherwise generate a privacy-safe SOS link."),
            ],
            [
              t("অভিভাবক কীভাবে সম্মতি দেবেন?", "How does guardian consent work?"),
              t("সম্মতি বাকি থাকলে অ্যাডমিন সিমুলেটেড অভিভাবক SMS (ডেমো) তৈরি করেন; পরীক্ষার্থী/শ্রুতিলেখক লিংক দেখেন না। আসল SMS পাঠানো হয় না।", "When consent is pending, an admin creates the simulated guardian SMS (demo); examinees and scribes never see the link. No real SMS is sent."),
            ],
            [
              t("লেখার আকার ও কনট্রাস্ট কীভাবে বদলাব?", "How can I change text size or contrast?"),
              t("উপরের সেটিংস বা ড্যাশবোর্ডের T আইকন থেকে ফন্ট বড় করা এবং Light/Dark/High-Contrast মোড চালু করা যায়।", "Use the header accessibility menu or dashboard T popover to switch themes and scale text size."),
            ],
          ].map(([q, a]) => (
            <details key={q} className="group px-6 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-[var(--color-text-primary)] sm:text-base">
                <span>{q}</span>
                <ChevronDown className="h-4 w-4 shrink-0 text-[var(--color-text-muted)] transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-2.5 text-sm leading-relaxed text-[var(--color-text-secondary)]">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="saas-card flex flex-wrap items-center justify-between gap-6 border-[var(--color-brand-primary)]/40 bg-[var(--color-success-bg)] p-8">
        <div>
          <h2 className="text-xl font-bold sm:text-2xl">
            {t("শুরু করুন", "Get started")}
          </h2>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            {t("পরীক্ষার্থী, শ্রুতিলেখক, কর্তৃপক্ষ ও সুপার অ্যাডমিন — ডেমো অ্যাকাউন্ট দিয়ে সরাসরি ট্রাই করুন।", "Try Examinee, Scribe, Authority and Super Admin dashboards with demo accounts.")}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/login" className="btn-primary px-5 py-2.5 text-sm">
            {t("লগইন করুন", "Sign in")}
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/features" className="btn-secondary px-5 py-2.5 text-sm">
            {t("টুলস দেখুন", "Explore tools")}
          </Link>
        </div>
      </section>
    </div>
  );
}
