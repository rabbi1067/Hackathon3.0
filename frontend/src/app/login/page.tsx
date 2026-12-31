"use client";
import NextImage from "next/image";

import { FormEvent, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Mail,
} from "lucide-react";
import { useApp } from "@/shared/components/AppContext";
import { useToast } from "@/components/ToastProvider";
import { apiRequest, ApiClientError, AuthUser } from "@/shared/lib/api";

const DEMO_ACCOUNTS = [
  { role: "EXAMINEE", email: "examinee@shrutisathi.demo", titleBn: "পরীক্ষার্থী", titleEn: "Examinee", subBn: "আবেদন ও শ্রুতিলেখক নির্বাচন", subEn: "Requests & scribe matching", dest: "/examinee" },
  { role: "SCRIBE", email: "scribe@shrutisathi.demo", titleBn: "শ্রুতিলেখক (শ্রেণি ৮)", titleEn: "Scribe (Class 8)", subBn: "আমন্ত্রণ গ্রহণ ও সম্মতি", subEn: "Invitations & conflict check", dest: "/scribe" },
  { role: "AUTHORITY", email: "authority@shrutisathi.demo", titleBn: "পরীক্ষা কর্তৃপক্ষ", titleEn: "Exam Authority", subBn: "রিভিউ ও অনুমোদন সিদ্ধান্ত", subEn: "Reviews & own activity log", dest: "/authority" },
  { role: "ADMIN", email: "admin@shrutisathi.demo", titleBn: "অ্যাডমিন", titleEn: "Admin", subBn: "সব ইউজার, রিপোর্ট ও অডিট লগ", subEn: "Full platform & all audit logs", dest: "/authority" },
  { role: "SUPER_ADMIN", email: "superadmin@shrutisathi.demo", titleBn: "সুপার অ্যাডমিন", titleEn: "Super Admin", subBn: "সম্পূর্ণ প্রশাসনিক কর্তৃত্ব", subEn: "Full admin & authority access", dest: "/authority" },
];

function GoogleIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const { lang, refreshUser, announce } = useApp();
  const { pushToast } = useToast();
  const isBn = lang === "bn";
  const t = (bn: string, en: string) => (isBn ? bn : en);

  const [mode, setMode] = useState<"login" | "signup" | "forgot" | "otp">("login");
  const [scribe, choose] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, show] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [captcha, setCaptcha] = useState<{ question: string; token: string } | null>(null);
  const [captchaAnswer, setCaptchaAnswer] = useState("");
  const [website, setWebsite] = useState("");
  const [otp, setOtp] = useState("");
  const [otpEmail, setOtpEmail] = useState("");

  async function loadCaptcha() {
    try {
      setCaptcha(await apiRequest<{ question: string; token: string }>("/api/v1/auth/captcha"));
      setCaptchaAnswer("");
    } catch {
      setCaptcha(null);
    }
  }

  useEffect(() => {
    const join = new URLSearchParams(location.search).get("join");
    if (join) {
      setMode("signup");
      choose(join === "scribe");
    }
    const oauthError = new URLSearchParams(location.search).get("error");
    if (oauthError === "google_not_configured") {
      setError(t("Google লগইন এখনো কনফিগার করা হয়নি।", "Google sign-in is not configured yet."));
    } else if (oauthError) {
      setError(t("Google দিয়ে লগইন করা যায়নি। আবার চেষ্টা করুন।", "Google sign-in failed. Please try again."));
    }
    void loadCaptcha();
  }, []);

  const performLogin = async (loginEmail: string, loginPass: string, redirectTo?: string, demo = false) => {
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const user = await apiRequest<AuthUser>("/api/v1/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: loginEmail,
          password: loginPass,
          website,
          ...(demo ? {} : { captchaToken: captcha?.token, captchaAnswer }),
        }),
      });
      await refreshUser();
      announce(`Signed in as ${user.role}`);
      pushToast(t("লগইন সফল হয়েছে!", "Login successful!"), "success");
      if (redirectTo) router.push(redirectTo);
      else if (user.role === "AUTHORITY" || user.role === "ADMIN" || user.role === "SUPER_ADMIN") router.push("/authority");
      else if (user.role === "SCRIBE") router.push("/scribe");
      else router.push("/examinee");
    } catch (e) {
      const msg = e instanceof ApiClientError ? e.message : t("লগইন ব্যর্থ হয়েছে। ইমেইল ও পাসওয়ার্ড যাচাই করুন।", "Invalid credentials or server unavailable.");
      if (e instanceof ApiClientError && e.code === "EMAIL_NOT_VERIFIED") {
        setOtpEmail(loginEmail);
        setOtp("");
        setMode("otp");
        setError(null);
        setNotice(t("আপনার ইমেইলে পাঠানো ৬ সংখ্যার কোডটি লিখুন।", "Enter the 6-digit code sent to your email."));
        return;
      }
      setError(msg);
      pushToast(msg, "error");
      if (!demo) void loadCaptcha();
    } finally {
      setLoading(false);
    }
  };

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (mode === "otp") {
      setLoading(true);
      try {
        await apiRequest("/api/v1/auth/verify-otp", {
          method: "POST",
          body: JSON.stringify({ email: otpEmail, otp }),
        });
        setMode("login");
        setEmail(otpEmail);
        setOtp("");
        setNotice(t("ইমেইল যাচাই হয়েছে। এখন লগইন করুন।", "Email verified. You can now sign in."));
      } catch (err) {
        const msg = err instanceof ApiClientError ? err.message : t("কোড যাচাই করা যায়নি।", "Could not verify code.");
        setError(msg);
      } finally {
        setLoading(false);
      }
      return;
    }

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
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(handle);
    if (!emailOk) {
      const msg = t("সঠিক ইমেইল ঠিকানা লিখুন (যেমন: name@example.com)।", "Please enter a valid email address (e.g. name@example.com).");
      setError(msg);
      pushToast(msg, "warning");
      return;
    }
    if (handle.length > 160) {
      const msg = t("ইমেইল সর্বোচ্চ ১৬০ অক্ষরের মধ্যে হতে হবে।", "Email must be 160 characters or fewer.");
      setError(msg);
      pushToast(msg, "warning");
      return;
    }
    if (mode === "login") {
      if (!password) {
        const msg = t("পাসওয়ার্ড লিখুন।", "Please enter your password.");
        setError(msg);
        pushToast(msg, "warning");
        return;
      }
      return performLogin(handle, password);
    }

    const fields = Object.fromEntries(new FormData(e.currentTarget));
    const fullName = String(fields.name ?? "").trim();
    if (fullName.length < 2 || fullName.length > 80) {
      const msg = t("পূর্ণ নাম ২ থেকে ৮০ অক্ষরের মধ্যে লিখুন।", "Full name must be between 2 and 80 characters.");
      setError(msg);
      pushToast(msg, "warning");
      return;
    }
    if (password.length < 8 || password.length > 72) {
      const msg = t("পাসওয়ার্ড ৮ থেকে ৭২ অক্ষরের মধ্যে হতে হবে।", "Password must be between 8 and 72 characters.");
      setError(msg);
      pushToast(msg, "warning");
      return;
    }
    if (scribe) {
      const g = Number(fields.grade);
      if (!Number.isInteger(g) || g < 1 || g > 16) {
        const msg = t("শ্রেণি ১ থেকে ১৬-এর মধ্যে লিখুন।", "Grade must be between 1 and 16.");
        setError(msg);
        pushToast(msg, "warning");
        return;
      }
    }

    setLoading(true);
    try {
      const created = await apiRequest<{ email: string; requiresOtp: boolean }>("/api/v1/auth/register", {
        method: "POST",
        body: JSON.stringify({
          ...fields,
          email: handle,
          password,
          role: scribe ? "SCRIBE" : "EXAMINEE",
          grade: scribe ? Number(fields.grade) : undefined,
          captchaToken: captcha?.token,
          captchaAnswer,
          website,
        }),
      });
      setEmail(created.email);
      setPassword("");
      if (created.requiresOtp) {
        setOtpEmail(created.email);
        setMode("otp");
        setNotice(t("আপনার ইমেইলে পাঠানো ৬ সংখ্যার কোড লিখে নিবন্ধন সম্পন্ন করুন।", "Enter the 6-digit email code to finish registration."));
        pushToast(t("যাচাইকরণ কোড ইমেইলে পাঠানো হয়েছে।", "Verification code sent to your email."), "success");
      } else {
        setMode("login");
        setError("");
        setNotice(t("অ্যাকাউন্ট তৈরি হয়েছে। এখন ইমেইল ও পাসওয়ার্ড দিয়ে লগইন করুন।", "Account created. Sign in with your email and password."));
        pushToast(t("অ্যাকাউন্ট সফলভাবে তৈরি হয়েছে!", "Account created successfully!"), "success");
      }
      void loadCaptcha();
    } catch (err) {
      const msg = err instanceof Error ? err.message : t("আবার চেষ্টা করুন।", "Could not create account.");
      setError(msg);
      pushToast(msg, "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto my-6 max-w-5xl space-y-5 px-2 sm:px-0">
      {/* Main Split Card (Exact UCN-inspired structure with ShrutiSathi Forest + Mint) */}
      <div className="saas-card grid overflow-hidden rounded-3xl lg:grid-cols-12">
        {/* Left Image Panel — wider 50% width so BOTH student & scribe fit with zero side cropping */}
        <aside className="relative min-h-[280px] overflow-hidden bg-[#0c1a17] lg:col-span-6 lg:min-h-[560px]">
          <NextImage unoptimized fill priority
            src="/brand/exam.webp"
            alt={t("পরীক্ষার্থী ও শ্রুতিলেখক", "Examinee and scribe on campus")}
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#081310]/95 via-[#081310]/30 to-transparent" />
          <div className="relative flex h-full flex-col justify-end p-6 sm:p-8">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#86d8a6]">
              SHRUTISATHI
            </span>
            <h2 className="mt-1.5 text-2xl font-extrabold leading-tight text-white sm:text-3xl">
              {t("আপনার কথা, সাথীর কলম।", "Equal access to every exam.")}
            </h2>
            <ul className="mt-4 space-y-2 text-xs font-medium text-white/90 sm:text-sm">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#86d8a6]" />
                <span>{t("নীতিমালা-ভিত্তিক শ্রুতিলেখক নির্বাচন", "Policy-verified scribe matching")}</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#86d8a6]" />
                <span>{t("মূল ও বিকল্প ব্যাকআপ সুরক্ষা", "Primary & backup swap protection")}</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#86d8a6]" />
                <span>{t("নিরাপদ ও অডিটযোগ্য অনুমোদন", "RBAC security & audit trail")}</span>
              </li>
            </ul>
          </div>
        </aside>

        {/* Right Form Panel */}
        <section className="flex flex-col justify-center bg-[var(--color-surface)] p-6 sm:p-10 lg:col-span-6">
          <h1 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-3xl">
            {mode === "signup"
              ? t("নতুন অ্যাকাউন্ট খুলুন", "Create your account")
              : mode === "otp"
                ? t("ইমেইল যাচাই", "Verify your email")
              : mode === "forgot"
                ? t("পাসওয়ার্ড রিসেট", "Reset password")
                : t("শ্রুতিসাথীতে লগইন", "Sign in to ShrutiSathi")}
          </h1>
          {mode !== "signup" && (
            <p className="mt-1.5 text-sm text-[var(--color-text-muted)]">
              {mode === "otp"
                ? t("আপনার ইমেইলে পাঠানো কোডটি লিখুন।", "Enter the code sent to your email.")
                : mode === "forgot"
                ? t("আপনার নিবন্ধিত ইমেইল দিন।", "Enter your registered email address.")
                : t("চালিয়ে যেতে ইমেইল ও পাসওয়ার্ড দিন।", "Enter your email and password to continue.")}
            </p>
          )}

          <form className="mt-6 grid gap-4" onSubmit={submit}>
            <input
              name="website"
              value={website}
              onChange={(event) => setWebsite(event.target.value)}
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="absolute -left-[10000px] h-px w-px opacity-0"
            />
            {mode === "otp" && (
              <>
                <label className="text-xs font-semibold text-[var(--color-text-secondary)]">
                  {t("ইমেইল", "Email")}
                  <input className="input-field mt-1.5" type="email" value={otpEmail} readOnly />
                </label>
                <label className="text-xs font-semibold text-[var(--color-text-secondary)]">
                  {t("৬ সংখ্যার কোড", "6-digit code")}
                  <input className="input-field mt-1.5" inputMode="numeric" autoComplete="one-time-code"
                    pattern="[0-9]{6}" maxLength={6} required value={otp} onChange={(event) => setOtp(event.target.value)} />
                </label>
              </>
            )}
            {mode === "signup" && (
              <>
                {mode !== "otp" && <label className="text-xs font-semibold text-[var(--color-text-secondary)]">
                  {t("আমি একজন", "Role")}
                  <select className="input-field mt-1.5" value={scribe ? "SCRIBE" : "EXAMINEE"} onChange={(e) => choose(e.target.value === "SCRIBE")}>
                    <option value="EXAMINEE">{t("পরীক্ষার্থী", "Student / Examinee")}</option>
                    <option value="SCRIBE">{t("শ্রুতিলেখক", "Scribe")}</option>
                  </select>
                </label>
                <label className="text-xs font-semibold text-[var(--color-text-secondary)]">
                  {t("পূর্ণ নাম", "Full name")}
                  <input className="input-field mt-1.5" name="name" required maxLength={80} placeholder={t("যেমন: আয়েশা রহমান", "e.g. Ayesha Rahman")} />
                </label>
                {scribe && (
                  <fieldset className="grid gap-3 sm:grid-cols-2">
                    <label className="text-xs font-semibold text-[var(--color-text-secondary)]">
                      {t("শ্রেণি", "Grade")}
                      <input className="input-field mt-1" type="number" name="grade" min={1} max={16} required />
                    </label>
                    <label className="text-xs font-semibold text-[var(--color-text-secondary)]">
                      {t("জন্মতারিখ (কাল্পনিক)", "Birth date (fictional)")}
                      <input className="input-field mt-1" type="date" name="birth" required />
                    </label>
                    {Object.entries({
                      institution: t("প্রতিষ্ঠান", "Institution"),
                      area: t("এলাকা", "Area"),
                      languages: t("ভাষা", "Languages"),
                      subjects: t("বিষয়", "Subjects"),
                    }).map(([name, label]) => (
                      <label key={name} className="text-xs font-semibold text-[var(--color-text-secondary)]">
                        {label}
                        <input className="input-field mt-1" required name={name} maxLength={120} />
                      </label>
                    ))}
                  </fieldset>
                )}
              </>
            )}

            <label className="text-xs font-semibold text-[var(--color-text-secondary)]">
              {t("ইমেইল অ্যাড্রেস", "Email Address")}
              <input
                type="email"
                value={email}
                required
                autoComplete="email"
                placeholder={mode === "signup" ? "you@example.com" : "you@shrutisathi.demo"}
                className="input-field mt-1.5"
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>}

            {mode !== "forgot" && mode !== "otp" && (
              <div>
                <label htmlFor="pass" className="text-xs font-semibold text-[var(--color-text-secondary)]">
                  {t("পাসওয়ার্ড", "Password")}
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="pass"
                    className="input-field pr-11"
                    type={visible ? "text" : "password"}
                    minLength={mode === "signup" ? 8 : 1}
                    maxLength={72}
                    required
                    placeholder={t("পাসওয়ার্ড লিখুন", "Enter your password")}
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
                {mode === "login" && (
                  <div className="mt-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => { setMode("forgot"); setError(null); setNotice(null); }}
                      className="text-xs font-semibold text-[var(--color-brand-primary)] hover:underline"
                    >
                      {t("পাসওয়ার্ড ভুলে গেছেন?", "Forgot password?")}
                    </button>
                  </div>
                )}

                {(mode === "login" || mode === "signup") && (
                  <div className="grid grid-cols-[1fr_auto] items-end gap-2">
                    <label className="text-xs font-semibold text-[var(--color-text-secondary)]">
                      {t("নিরাপত্তা যাচাই", "Quick math check")}
                      <div className="mt-1.5 flex items-center gap-2">
                        <span className="min-w-24 rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] px-3 py-2 text-center font-mono text-sm">
                          {captcha?.question ?? "…"}
                        </span>
                        <input className="input-field min-w-0" type="number" min={2} max={18} required
                          value={captchaAnswer} onChange={(event) => setCaptchaAnswer(event.target.value)}
                          aria-label={t("গণিতের উত্তর", "Math answer")} />
                      </div>
                    </label>
                    <button type="button" onClick={() => void loadCaptcha()} className="btn-secondary h-10 px-3 text-xs">
                      {t("রিফ্রেশ", "Refresh")}
                    </button>
                  </div>
                )}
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

            <button disabled={loading} className="btn-primary w-full py-3 text-sm">
              {loading
                ? "Please wait…"
                : mode === "signup"
                  ? t("অ্যাকাউন্ট খুলুন", "Create account")
                  : mode === "otp"
                    ? t("কোড যাচাই করুন", "Verify code")
                  : mode === "forgot"
                    ? t("রিসেট লিংক পাঠান", "Send reset link")
                    : t("সাইন ইন করুন", "Sign in")}
            </button>
          </form>

          {mode === "login" ? (
            <div className="mt-5 space-y-4">
              {/* OR Divider + Google Sign-In Preview */}
              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-[var(--color-border)]" />
                <span className="mx-3 shrink-0 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                  {t("অথবা", "OR")}
                </span>
                <div className="flex-grow border-t border-[var(--color-border)]" />
              </div>

              <a
                href="/api/v1/auth/google/start"
                className="btn-secondary w-full py-2.5 text-sm"
              >
                <GoogleIcon />
                <span>{t("Google দিয়ে চালিয়ে যান", "Continue with Google")}</span>
              </a>

              {/* New Account Divider */}
              <div className="relative flex items-center pt-1">
                <div className="flex-grow border-t border-[var(--color-border)]" />
                <span className="mx-3 shrink-0 text-xs text-[var(--color-text-muted)]">
                  {t("শ্রুতিসাথীতে নতুন?", "New to ShrutiSathi?")}
                </span>
                <div className="flex-grow border-t border-[var(--color-border)]" />
              </div>

              <button
                type="button"
                onClick={() => { setMode("signup"); setError(null); setNotice(null); setPassword(""); setEmail(""); }}
                className="btn-secondary w-full py-2.5 text-sm font-bold"
              >
                {t("নতুন অ্যাকাউন্ট তৈরি করুন", "Create account")}
              </button>
            </div>
          ) : mode === "otp" ? (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <button type="button" onClick={() => {
                setLoading(true);
                void apiRequest("/api/v1/auth/resend-otp", {
                  method: "POST", body: JSON.stringify({ email: otpEmail }),
                }).then(() => setNotice(t("নতুন কোড পাঠানো হলে ইমেইলে পাবেন।", "If verification is pending, a new code has been sent."))
                  .catch(() => setError(t("কোড পাঠানো যায়নি।", "Could not resend code.")))
                  .finally(() => setLoading(false));
              }} disabled={loading} className="text-xs font-semibold text-[var(--color-brand-primary)] hover:underline">
                {t("কোড আবার পাঠান", "Resend code")}
              </button>
              <button type="button" onClick={() => { setMode("login"); setError(null); setNotice(null); }} className="text-xs font-semibold text-[var(--color-brand-primary)] hover:underline">
                {t("← লগইনে ফিরুন", "← Back to sign in")}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => { setMode("login"); setError(null); setNotice(null); }}
              className="mt-5 text-center text-xs font-semibold text-[var(--color-brand-primary)] hover:underline"
            >
              {t("← সাইন ইন পেজে ফিরে যান", "← Back to Sign in")}
            </button>
          )}
        </section>
      </div>

      {/* Separate Quick Role Switch Strip (matches UCN screenshot) */}
      <section className="saas-card rounded-2xl p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-bold text-[var(--color-text-primary)]">
            {t("ডেমো অ্যাকাউন্ট (কাল্পনিক তথ্য) • দ্রুত রোল সুইচ", "Demo accounts (synthetic data) • Quick Role Switch")}
          </div>
          <span className="status-badge status-warning font-mono text-[10px]">
            DemoPass@2026
          </span>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {DEMO_ACCOUNTS.map((a) => (
            <button
              key={a.email}
              type="button"
              disabled={loading}
              onClick={() => void performLogin(a.email, "DemoPass@2026", a.dest, true)}
              className="rounded-xl border border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] px-3.5 py-2.5 text-left transition hover:border-[var(--color-brand-primary)]"
            >
              <div className="text-xs font-bold text-[var(--color-text-primary)]">
                {t(a.titleBn, a.titleEn)}
              </div>
              <div className="mt-0.5 truncate text-[11px] text-[var(--color-text-muted)]">
                {t(a.subBn, a.subEn)}
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
