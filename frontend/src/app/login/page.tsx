"use client";

import { FormEvent, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Mail, ShieldCheck, UserCheck, Users } from "lucide-react";
import { useApp } from "@/shared/components/AppContext";
import { apiRequest, ApiClientError, AuthUser } from "@/shared/lib/api";

const DEMO_ACCOUNTS = [
  { role: "EXAMINEE", email: "examinee@shrutisathi.demo", titleBn: "পরীক্ষার্থী (Examinee)", titleEn: "Examinee Demo", dest: "/examinee", icon: UserCheck },
  { role: "SCRIBE", email: "scribe@shrutisathi.demo", titleBn: "শ্রুতিলিপিকার (Scribe)", titleEn: "Scribe Demo (Class 8)", dest: "/scribe", icon: Users },
  { role: "AUTHORITY", email: "authority@shrutisathi.demo", titleBn: "পরীক্ষা কর্তৃপক্ষ (Authority)", titleEn: "Exam Authority Demo", dest: "/authority", icon: ShieldCheck },
  { role: "ADMIN", email: "admin@shrutisathi.demo", titleBn: "সুপার অ্যাডমিন (Super Admin)", titleEn: "Super Admin Demo", dest: "/authority", icon: ShieldCheck },
];

export default function LoginPage() {
  const router = useRouter();
  const { lang, refreshUser, announce } = useApp();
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
    if (location.hash === "#roles") document.getElementById("roles")?.setAttribute("open", "");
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
      if (redirectTo) router.push(redirectTo);
      else if (user.role === "AUTHORITY" || user.role === "ADMIN") router.push("/authority");
      else if (user.role === "SCRIBE") router.push("/scribe");
      else router.push("/examinee");
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Login failed. Check credentials and backend.");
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
      } catch (err) {
        setError(err instanceof ApiClientError ? err.message : "Could not process request.");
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
      await performLogin(created.email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-layout">
      <div className="auth-art">
        <img src="/brand/exam.webp" alt="" />
        <p>{t("পরীক্ষায় সমান সুযোগ, সবার অধিকার।", "Equal access to every exam.")}</p>
      </div>

      <div className="auth-panel">
        <h1>
          {mode === "signup"
            ? t("অ্যাকাউন্ট খুলুন", "Create an account")
            : mode === "forgot"
              ? t("পাসওয়ার্ড রিসেট", "Forgot password")
              : t("স্বাগতম", "Welcome back")}
        </h1>
        <p>
          {mode === "signup"
            ? t("শুধু কাল্পনিক তথ্য দিন।", "Use fictional data only.")
            : mode === "forgot"
              ? t("আপনার ফিক্সড ইমেইল দিন (পরিবর্তনযোগ্য নয়)।", "Enter your registered email (emails remain fixed).")
              : t("সরাসরি ইমেইল অথবা ইউজারনেম দিয়ে লগইন করুন।", "Sign in directly with your email or username.")}
        </p>

        <form className="my-5 grid gap-4" onSubmit={submit}>
          {mode === "signup" && (
            <>
              <label>
                {t("আমি একজন", "I am a")}
                <select className="input-field" value={scribe ? "SCRIBE" : "EXAMINEE"} onChange={(e) => choose(e.target.value === "SCRIBE")}>
                  <option value="EXAMINEE">{t("পরীক্ষার্থী", "Student")}</option>
                  <option value="SCRIBE">{t("শ্রুতিলেখক", "Scribe")}</option>
                </select>
              </label>
              <label>
                {t("ছদ্মনাম", "Display alias")}
                <input className="input-field" name="name" required maxLength={80} />
              </label>
              {scribe && (
                <fieldset className="grid gap-3 sm:grid-cols-2">
                  <label>
                    {t("শ্রেণি", "Grade")}
                    <input className="input-field" type="number" name="grade" min={1} max={16} required />
                  </label>
                  <label>
                    {t("জন্মতারিখ (কাল্পনিক)", "Fictional birth date")}
                    <input className="input-field" type="date" name="birth" required />
                  </label>
                  {Object.entries({
                    institution: t("প্রতিষ্ঠান", "Institution"),
                    area: t("এলাকা", "Area"),
                    languages: t("ভাষা", "Languages"),
                    subjects: t("বিষয়", "Subjects"),
                  }).map(([name, label]) => (
                    <label key={name}>
                      {label}
                      <input className="input-field" required name={name} maxLength={120} />
                    </label>
                  ))}
                </fieldset>
              )}
            </>
          )}

          <label>
            {mode === "signup" ? t("ইউজারনেম", "Username") : t("ডিরেক্ট ইমেইল / ইউজারনেম", "Email or username")}
            <input
              type={mode === "forgot" ? "email" : "text"}
              value={email}
              required
              autoComplete="username"
              placeholder={mode === "signup" ? "student_demo" : "examinee@shrutisathi.demo"}
              pattern={mode === "signup" ? "[a-zA-Z0-9_\\-]{3,40}" : undefined}
              className="input-field"
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          {mode !== "forgot" && (
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label htmlFor="pass" className="text-sm font-semibold">
                  {t("পাসওয়ার্ড", "Password")}
                  {mode === "signup" && t(" (১০+ অক্ষর)", " (10+ chars)")}
                </label>
                {mode === "login" && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode("forgot");
                      setError(null);
                      setNotice(null);
                    }}
                    className="text-link text-xs"
                  >
                    {t("পাসওয়ার্ড ভুলে গেছেন?", "Forgot password?")}
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  id="pass"
                  className="input-field pr-12"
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
                  className="tool absolute right-1 top-1"
                  aria-label={visible ? t("লুকান", "Hide password") : t("দেখুন", "Show password")}
                  onClick={() => show(!visible)}
                >
                  {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          )}

          {notice && (
            <div role="status" className="rounded-xl border border-[var(--color-success-border)] bg-[var(--color-success-bg)] p-3 text-xs text-[var(--color-success)]">
              <Mail className="mr-1.5 inline h-3.5 w-3.5" />
              {notice}
            </div>
          )}
          {error && (
            <p role="alert" className="rounded-xl border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] p-3 text-xs text-[var(--color-danger)]">
              {error}
            </p>
          )}

          <button disabled={loading} className="btn-primary w-full">
            {loading
              ? "…"
              : mode === "signup"
                ? t("অ্যাকাউন্ট খুলুন", "Create account")
                : mode === "forgot"
                  ? t("রিসেট নোটিশ পাঠান", "Send Reset Notice")
                  : t("লগইন করুন", "Sign in")}
            <ArrowRight size={18} />
          </button>
        </form>

        <div className="flex flex-wrap gap-4">
          {mode === "login" ? (
            <button
              type="button"
              className="text-link"
              onClick={() => { setMode("signup"); setError(null); setNotice(null); setPassword(""); setEmail(""); }}
            >
              {t("নতুন ব্যবহারকারী? অ্যাকাউন্ট খুলুন", "New here? Create an account")}
            </button>
          ) : (
            <button
              type="button"
              className="text-link"
              onClick={() => { setMode("login"); setError(null); setNotice(null); }}
            >
              {t("← লগইনে ফিরে যান", "← Back to Sign in")}
            </button>
          )}
        </div>

        <details id="roles" className="mt-6 border-t border-[var(--color-border)] pt-4">
          <summary>{t("ডেমো অ্যাকাউন্ট (এক ক্লিক)", "Demo accounts (one-click)")}</summary>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {DEMO_ACCOUNTS.map((a) => (
              <button
                type="button"
                disabled={loading}
                key={a.email}
                className="btn-secondary justify-start text-xs"
                onClick={() => void performLogin(a.email, "DemoPass@2026", a.dest)}
              >
                <a.icon size={15} />
                <span>{t(a.titleBn, a.titleEn)}</span>
              </button>
            ))}
          </div>
        </details>
      </div>
    </div>
  );
}
