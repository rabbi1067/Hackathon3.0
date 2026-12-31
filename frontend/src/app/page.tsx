"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import {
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
import { apiRequest } from "@/shared/lib/api";

type Result = {
  outcome: string;
  extraTimeMinutes: number;
  explanationBn: string;
  explanationEn: string;
};

type OverviewStats = {
  demoRequestsTracked: number;
  demoScribesAvailable: number;
  approved: number;
};

type StoryItem = {
  id: string;
  initials: string;
  badge: string;
  quote: string;
  authorMeta: string;
  accent: string;
  synthetic: boolean;
};

const STORY_ACCENT: Record<string, string> = {
  FOREST: "bg-[#0e5c45] text-[#f5b82e]",
  MINT: "bg-[#1a4035] text-[#86d8a6]",
  MARIGOLD: "bg-[#f5b82e] text-[#0c1a17]",
};

export default function HomePage() {
  const { lang, user } = useApp();
  const t = (bn: string, en: string) => (lang === "bn" ? bn : en);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [stories, setStories] = useState<StoryItem[]>([]);
  const [showAllStories, setShowAllStories] = useState(false);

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
        "Compare policy-verified candidates and nominate both primary and backup scribes."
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
      copy: t("স্তরভিত্তিক যোগ্যতা যাচাই (SSC → সর্বোচ্চ শ্রেণি ৮) ও অতিরিক্ত সময় হিসাব।", "Level-specific eligibility rules (SSC max Class 8) and verified extra-time math."),
    },
    {
      Icon: RefreshCw,
      title: t("অটো ব্যাকআপ সুরক্ষা", "Atomic Backup Swap"),
      copy: t("মূল শ্রুতিলেখক সরে গেলে কনফ্লিক্ট চেক করে বিকল্প স্বয়ংক্রিয়ভাবে দায়িত্ব নেয়।", "Primary withdrawal safely promotes the backup scribe without double-booking."),
    },
    {
      Icon: Lock,
      title: t("RBAC ও অডিট লগ", "RBAC & Audit Trail"),
      copy: t("সুপার অ্যাডমিন সবার লগ দেখেন; অন্যরা শুধু নিজের অ্যাক্টিভিটি দেখতে পান।", "Super Admin sees all system events; non-admin roles see strictly their own activity."),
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
            <span className="text-[var(--color-brand-primary)] underline decoration-[var(--color-brand-accent)] decoration-4 underline-offset-8">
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

      {/* LIVE IMPACT METRICS STRIP */}
      <section aria-label={t("লাইভ সিন্থেটিক পরিসংখ্যান", "Live synthetic statistics")} className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: t("ডেমো আবেদন", "Tracked Requests"), value: stats?.demoRequestsTracked ?? "—" },
          { label: t("যাচাইকৃত শ্রুতিলেখক", "Active Scribe Pool"), value: stats?.demoScribesAvailable ?? "—" },
          { label: t("অনুমোদিত", "Approved Cases"), value: stats?.approved ?? "—" },
          { label: t("নীতিমালা সংস্করণ", "Policy Engine"), value: "2025 Demo" },
        ].map((item) => (
          <div key={item.label} className="saas-card flex flex-col justify-between p-5">
            <span className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
              {item.label}
            </span>
            <span className="mt-2 text-2xl font-bold text-[var(--color-text-primary)] sm:text-3xl">
              {item.value}
            </span>
          </div>
        ))}
      </section>


      {/* IMPACT + WHO IS ELIGIBLE */}
      <section id="impact" className="space-y-6">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("কেন এই প্ল্যাটফর্ম দরকার", "Why this platform matters")}</h2>
          <p className="mt-1.5 text-sm text-[var(--color-text-secondary)]">
            {t("বাংলাদেশে দৃষ্টিপ্রতিবন্ধী মানুষের সংখ্যা প্রায় পাঁচ লাখ (আনুমানিক হিসাব)। যেসব পরীক্ষার্থী নিজে লিখতে পারে না — দৃষ্টিপ্রতিবন্ধকতা, হাত কাঁপা বা মোটর প্রতিবন্ধকতার কারণে — তাদের জন্য ২০২৫ সালের শ্রুতিলেখক নীতিমালা আছে: SSC-তে শ্রুতিলেখক সর্বোচ্চ শ্রেণি ৮, প্রতি ঘণ্টায় ১৫ মিনিট অতিরিক্ত সময়। তবু প্রতি বছর শিক্ষার্থীদের নিজেদেরই শ্রুতিলেখক খুঁজতে হয়।",
               "Bangladesh has roughly half a million visually impaired people (estimate). For examinees who cannot write themselves — visual impairment, hand tremor or motor disability — the 2025 scribe policy sets SSC scribes at maximum Class 8 with 15 extra minutes per hour. Yet students still hunt for scribes on their own every year.")}
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            [t("প্রায় ৫ লাখ", "~500,000"), t("দৃষ্টিপ্রতিবন্ধী মানুষ বাংলাদেশে (আনুমানিক)", "visually impaired people in Bangladesh (estimate)")],
            [t("শ্রেণি ৮", "Class 8"), t("SSC শ্রুতিলেখকের সর্বোচ্চ শ্রেণি, ২০২৫ নীতিমালা", "maximum SSC scribe class, 2025 policy")],
            [t("+১৫ মিনিট", "+15 min"), t("প্রতি ঘণ্টা পরীক্ষায় অতিরিক্ত সময়", "extra time per exam hour")],
          ].map(([big, small]) => (
            <div key={big} className="saas-card p-5">
              <div className="text-2xl font-bold text-[var(--color-brand-primary)]">{big}</div>
              <p className="mt-1 text-xs text-[var(--color-text-secondary)]">{small}</p>
            </div>
          ))}
        </div>
      </section>

      {/* SUCCESS STORIES (DB-backed, Admin-managed — shows 3 + See more) */}
      {stories.length > 0 && (
        <section id="stories" className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("সাফল্যের গল্প", "Success stories")}</h2>
              <p className="mt-1.5 text-sm text-[var(--color-text-secondary)]">
                {t("উদাহরণস্বরূপ দৃশ্যকল্প — সম্মতিসাপেক্ষে বাস্তব অভিজ্ঞতা যুক্ত হবে।", "Illustrative scenarios — real stories will be added with consent.")}
              </p>
            </div>
            <Link href="/features" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-brand-primary)] hover:underline">
              {t("সব টুলস দেখুন", "Explore all tools")}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {(showAllStories ? stories : stories.slice(0, 3)).map((story) => (
              <figure key={story.id} className="saas-card flex flex-col justify-between p-6 transition hover:border-[var(--color-brand-primary)]">
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span aria-hidden="true" className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl text-sm font-extrabold tracking-wide ${STORY_ACCENT[story.accent] ?? STORY_ACCENT.FOREST}`}>
                      {story.initials}
                    </span>
                    <span className="rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] px-2.5 py-1 text-[11px] font-semibold text-[var(--color-text-secondary)]">
                      {story.badge}
                    </span>
                  </div>
                  <blockquote className="mt-5 text-sm leading-relaxed text-[var(--color-text-primary)]">
                    “{story.quote}”
                  </blockquote>
                </div>
                <figcaption className="mt-5 flex items-center justify-between gap-2 border-t border-[var(--color-border)] pt-3 text-xs font-medium text-[var(--color-text-muted)]">
                  <span>{story.authorMeta}</span>
                  {story.synthetic && <span className="text-[10px] uppercase tracking-wide">{t("নমুনা", "Sample")}</span>}
                </figcaption>
              </figure>
            ))}
          </div>
          {stories.length > 3 && (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={() => setShowAllStories((prev) => !prev)}
                className="btn-secondary rounded-full px-6 py-2 text-xs font-semibold"
              >
                {showAllStories
                  ? t("কম দেখুন", "Show less")
                  : t(`আরও দেখুন (+${stories.length - 3})`, `See more stories (+${stories.length - 3})`)}
              </button>
            </div>
          )}
        </section>
      )}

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
                    : "border-[var(--color-success-border)] bg-[var(--color-success-bg)]"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {result.outcome === "REJECTED" ? (
                    <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-danger)]" />
                  ) : (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-success)]" />
                  )}
                  <div>
                    <div className="font-bold">{t(result.explanationBn, result.explanationEn)}</div>
                    <div className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
                      {t("ফলাফল", "Outcome")}: {result.outcome}
                    </div>
                  </div>
                </div>
                <span className="status-badge status-warning font-mono text-xs">
                  +{result.extraTimeMinutes} {t("মিনিট", "min")}
                </span>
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
            {t("পরীক্ষার্থী, শ্রুতিলেখক, কর্তৃপক্ষ ও সুপার অ্যাডমিন — সবগুলো ড্যাশবোর্ড সচল।", "Examinee, Scribe, Authority and Super Admin dashboards ready with zero signup.")}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/login" className="btn-primary px-5 py-2.5 text-sm">
            {t("লগইন করুন", "Sign in")}
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/features" className="btn-secondary px-5 py-2.5 text-sm">
            {t("সুবিধাগুলো দেখুন", "View features")}
          </Link>
        </div>
      </section>
    </div>
  );
}
