"use client";

import { FormEvent, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import { useApp } from "@/shared/components/AppContext";
import { useToast } from "@/components/ToastProvider";
import { apiRequest, ApiClientError, AuthUser } from "@/shared/lib/api";

const DEMO_ACCOUNTS = [
  { role: "EXAMINEE", email: "examinee@shrutisathi.demo", titleBn: "পরীক্ষার্থী", titleEn: "Examinee", dest: "/examinee", icon: UserCheck },
  { role: "SCRIBE", email: "scribe@shrutisathi.demo", titleBn: "শ্রুতিলিপিকার (শ্রেণি ৮)", titleEn: "Scribe (Class 8)", dest: "/scribe", icon: Users },
  { role: "AUTHORITY", email: "authority@shrutisathi.demo", titleBn: "কর্তৃপক্ষ", titleEn: "Exam Authority", dest: "/authority", icon: ShieldCheck },
  { role: "ADMIN", email: "admin@shrutisathi.demo", titleBn: "সুপার অ্যাডমিন", titleEn: "Super Admin", dest: "/authority", icon: Lock },
];

export default function LoginPage() {
  const router = useRouter();
  const { lang, refreshUser, announce } = useApp();
  const { pushToast } = useToast();
  const isBn = lang === "bn";
  const t = (bn: string, en: string) => (isBn ? bn : en);

  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [scribe, choose] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, show] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const join = new URLSearchParams(location.search).get("join");
    if (join) {
      setMode("signup");
      choose(join === "scribe");
    }
  }, []);

  const performLogin = async (loginEmail: string, loginPass: string, redirectTo?: string) => {
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const user = await apiRequest<AuthUser>("/api/v1/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: loginEmail, password: loginPass }),
      });
      await refreshUser();
      announce(`Signed in as ${user.role}`);
      pushToast(t(`স্বাগতম, ${user.fullName}`, `Signed in as ${user.role}`), "success");
      if (redirectTo) router.push(redirectTo);
      else if (user.role === "AUTHORITY" || user.role === "ADMIN") router.push("/authority");
      else if (user.role === "SCRIBE") router.push("/scribe");
      else router.push("/examinee");
    } catch (e) {
      const msg = e instanceof ApiClientError ? e.message : t("লগইন ব্যর্থ হয়েছে। ইমেইল ও পাসওয়ার্ড যাচাই করুন।", "Invalid credentials or server unavailable.");
      setError(msg);
      pushToast(msg, "error");
    } finally {
      setLoading(false);
    }
  };

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (mode === "forgot") {
      setLoading(true);
      try {
        const res = await apiRequest<{ message: string }>("/api/v1/auth/forgot-password", {
          method: "POST",
          body: JSON.stringify({ email: email.trim().toLowerCase() }),
        });
        setNotice(res.message);
        pushToast(t("রিসেট নোটিশ পাঠানো হয়েছে (সিমুলেটেড)।", "Reset notice recorded (simulated)."), "success");
      } catch (err) {
        const msg = err instanceof ApiClientError ? err.message : "Could not process request.";
        setError(msg);
        pushToast(msg, "error");
      } finally {
        setLoading(false);
      }
      return;
    }

    const handle = email.trim().toLowerCase();
    if (mode === "login") {
      return performLogin(handle.includes("@") ? handle : `${handle}@shrutisathi.demo`, password);
    }

    setLoading(true);
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const created = await apiRequest<{ email: string }>("/api/v1/auth/register", {
        method: "POST",
        body: JSON.stringify({
          ...fields,
          handle,
          password,
          role: scribe ? "SCRIBE" : "EXAMINEE",
          grade: scribe ? Number(fields.grade) : undefined,
        }),
      });
      pushToast(t("অ্যাকাউন্ট তৈরি হয়েছে!", "Account created! Signing you in…"), "success");
      await performLogin(created.email, password);
    } catch (err) {
      const msg = err instanceof Error ? err.message : t("আবার চেষ্টা করুন।", "Could not create account.");
      setError(msg);
      pushToast(msg, "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto my-6 max-w-5xl">
      <div className="saas-card grid overflow-hidden lg:grid-cols-12">
        {/* Balanced Brand Panel (Zero awkward image crop) */}
        <aside className="flex flex-col justify-between gap-6 bg-[#0c1a17] p-6 text-[#f3f5ef] sm:p-8 lg:col-span-5">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#86d8a6]/30 bg-[#86d8a6]/10 px-3 py-1 text-[11px] font-semibold text-[#86d8a6]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>SDG 10 • Target 10.2</span>
            </div>
            <h2 className="text-2xl font-bold leading-snug">
              {t("পরীক্ষায় সমান সুযোগ, সবার অধিকার।", "Accessible exams, coordinated with care.")}
            </h2>
            <p className="text-xs leading-relaxed text-[#b5c6be]">
              {t(
                "নীতিমালা-সচেতন শ্রুতিলেখক নির্বাচন, ব্যাকআপ সুরক্ষা ও অডিটযোগ্য অনুমোদনের একীভূত প্ল্যাটফর্ম।",
                "Policy-aware scribe matching, backup swap protection, safeguarding and auditable approvals."
              )}
            </p>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#86d8a6]/20 bg-[#112420] p-1.5">
            <img
              src="/brand/exam.webp"
              alt={t("পরীক্ষার্থী ও শ্রুতিলেখক", "Examinee and scribe collaborating on campus")}
              className="aspect-[3/2] w-full rounded-xl object-cover"
            />
          </div>

          <ul className="space-y-2 text-xs text-[#d4dfd9]">
            {[
              t("২০২৫ নীতিমালা ইঞ্জিন (SSC সর্বোচ্চ শ্রেণি ৮)", "Policy 2025 engine (SSC max Class 8)"),
              t("রোল-ভিত্তিক সিকিউরিটি ও অডিট লগ", "RBAC security & audit trail"),
              t("জিরো-PII জরুরি SOS লিংক", "Zero-PII emergency SOS link"),
            ].map((item) => (
              <li key={item} className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#86d8a6]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </aside>

        {/* Form Panel */}
        <section className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-7">
          {/* Mode Tabs */}
          {mode !== "forgot" && (
            <div className="mb-5 inline-flex w-fit rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-1">
              <button
                type="button"
                onClick={() => { setMode("login"); setError(null); setNotice(null); }}
                className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                  mode === "login"
                    ? "bg-[var(--color-brand-primary)] text-[var(--color-brand-primary-text)]"
                    : "text-[var(--color-text-secondary)]"
                }`}
              >
                {t("লগইন", "Sign in")}
              </button>
              <button
                type="button"
                onClick={() => { setMode("signup"); setError(null); setNotice(null); setPassword(""); setEmail(""); }}
                className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                  mode === "signup"
                    ? "bg-[var(--color-brand-primary)] text-[var(--color-brand-primary-text)]"
                    : "text-[var(--color-text-secondary)]"
                }`}
              >
                {t("অ্যাকাউন্ট খুলুন", "Create account")}
              </button>
            </div>
          )}

          <h1 className="text-2xl font-bold tracking-tight">
            {mode === "signup"
              ? t("নতুন অ্যাকাউন্ট", "Create a demo account")
              : mode === "forgot"
                ? t("পাসওয়ার্ড রিসেট", "Forgot password")
                : t("স্বাগতম", "Welcome back")}
          </h1>
          <p className="mt-1 text-xs text-[var(--color-text-muted)]">
            {mode === "signup"
              ? t("শুধু কাল্পনিক তথ্য ব্যবহার করুন।", "Use synthetic/fictional data only.")
              : mode === "forgot"
                ? t("আপনার নিবন্ধিত ইমেইল দিন।", "Enter your registered email address.")
                : t("ইমেইল অথবা ইউজারনেম দিয়ে লগইন করুন।", "Sign in with your email or username.")}
          </p>

          <form className="mt-5 grid gap-4" onSubmit={submit}>
            {mode === "signup" && (
              <>
                <label className="text-xs font-semibold">
                  {t("আমি একজন", "Role")}
                  <select className="input-field mt-1" value={scribe ? "SCRIBE" : "EXAMINEE"} onChange={(e) => choose(e.target.value === "SCRIBE")}>
                    <option value="EXAMINEE">{t("পরীক্ষার্থী", "Student / Examinee")}</option>
                    <option value="SCRIBE">{t("শ্রুতিলেখক", "Scribe")}</option>
                  </select>
                </label>
                <label className="text-xs font-semibold">
                  {t("ছদ্মনাম", "Display name")}
                  <input className="input-field mt-1" name="name" required maxLength={80} placeholder="e.g. Demo Student" />
                </label>
                {scribe && (
                  <fieldset className="grid gap-3 sm:grid-cols-2">
                    <label className="text-xs font-semibold">
                      {t("শ্রেণি", "Grade")}
                      <input className="input-field mt-1" type="number" name="grade" min={1} max={16} required />
                    </label>
                    <label className="text-xs font-semibold">
                      {t("জন্মতারিখ (কাল্পনিক)", "Birth date (fictional)")}
                      <input className="input-field mt-1" type="date" name="birth" required />
                    </label>
                    {Object.entries({
                      institution: t("প্রতিষ্ঠান", "Institution"),
                      area: t("এলাকা", "Area"),
                      languages: t("ভাষা", "Languages"),
                      subjects: t("বিষয়", "Subjects"),
                    }).map(([name, label]) => (
                      <label key={name} className="text-xs font-semibold">
                        {label}
                        <input className="input-field mt-1" required name={name} maxLength={120} />
                      </label>
                    ))}
                  </fieldset>
                )}
              </>
            )}

            <label className="text-xs font-semibold">
              {mode === "signup" ? t("ইউজারনেম", "Username") : t("ইমেইল বা ইউজারনেম", "Email or username")}
              <input
                type={mode === "forgot" ? "email" : "text"}
                value={email}
                required
                autoComplete="username"
                placeholder={mode === "signup" ? "student_demo" : "examinee@shrutisathi.demo"}
                pattern={mode === "signup" ? "[a-zA-Z0-9_\\-]{3,40}" : undefined}
                className="input-field mt-1"
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>

            {mode !== "forgot" && (
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label htmlFor="pass" className="text-xs font-semibold">
                    {t("পাসওয়ার্ড", "Password")}
                    {mode === "signup" && t(" (১০+ অক্ষর)", " (10+ chars)")}
                  </label>
                  {mode === "login" && (
                    <button
                      type="button"
                      onClick={() => { setMode("forgot"); setError(null); setNotice(null); }}
                      className="text-xs font-semibold text-[var(--color-brand-primary)] hover:underline"
                    >
                      {t("পাসওয়ার্ড ভুলে গেছেন?", "Forgot password?")}
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    id="pass"
                    className="input-field pr-11"
                    type={visible ? "text" : "password"}
                    minLength={mode === "signup" ? 10 : 1}
                    maxLength={72}
                    required
                    autoComplete={mode === "signup" ? "new-password" : "current-password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="absolute right-2 top-2 rounded-lg p-1.5 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
                    aria-label={visible ? t("লুকান", "Hide password") : t("দেখুন", "Show password")}
                    onClick={() => show(!visible)}
                  >
                    {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            )}

            {notice && (
              <div role="status" className="flex items-start gap-2 rounded-xl border border-[var(--color-success-border)] bg-[var(--color-success-bg)] p-3 text-xs text-[var(--color-success)]">
                <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{notice}</span>
              </div>
            )}
            {error && (
              <div role="alert" className="flex items-start gap-2 rounded-xl border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] p-3 text-xs text-[var(--color-danger)]">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button disabled={loading} className="btn-primary w-full py-2.5 text-sm">
              {loading
                ? "Please wait…"
                : mode === "signup"
                  ? t("অ্যাকাউন্ট খুলুন", "Create account")
                  : mode === "forgot"
                    ? t("রিসেট নোটিশ পাঠান", "Send reset notice")
                    : t("লগইন করুন", "Sign in")}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {mode === "forgot" && (
            <button type="button" onClick={() => { setMode("login"); setError(null); setNotice(null); }} className="mt-4 text-left text-xs font-semibold text-[var(--color-brand-primary)] hover:underline">
              {t("← লগইনে ফিরে যান", "← Back to Sign in")}
            </button>
          )}

          {/* Always-visible One-Click Judge Demo Login */}
          <div id="roles" className="mt-6 border-t border-[var(--color-border)] pt-5">
            <div className="mb-2.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
              <span>{t("এক-ক্লিক ডেমো লগইন", "One-click demo login")}</span>
              <span className="font-mono">DemoPass@2026</span>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {DEMO_ACCOUNTS.map((a) => (
                <button
                  type="button"
                  disabled={loading}
                  key={a.email}
                  className="btn-secondary justify-start px-3.5 py-2 text-xs"
                  onClick={() => void performLogin(a.email, "DemoPass@2026", a.dest)}
                >
                  <a.icon className="h-3.5 w-3.5 shrink-0 text-[var(--color-brand-primary)]" />
                  <span className="truncate">{t(a.titleBn, a.titleEn)}</span>
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
