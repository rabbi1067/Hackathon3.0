"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, ShieldCheck, UserCheck, Users } from "lucide-react";
import { useApp } from "@/shared/components/AppContext";
import { apiRequest, ApiClientError, AuthUser } from "@/shared/lib/api";

const DEMO_ACCOUNTS = [
  {
    role: "EXAMINEE",
    email: "examinee@shrutisathi.demo",
    titleBn: "পরীক্ষার্থী (Examinee)",
    titleEn: "Examinee Demo",
    descBn: "আবেদন তৈরি, ম্যাচিং, ব্যাকআপ প্রমোশন, SOS লিংক ও বাংলা প্রিন্ট খসড়া।",
    descEn: "Create exam requests, view matches, SOS links & printable drafts.",
    dest: "/examinee",
    icon: UserCheck,
  },
  {
    role: "SCRIBE",
    email: "scribe@shrutisathi.demo",
    titleBn: "শ্রুতিলিপিকার (Scribe)",
    titleEn: "Scribe Demo (Class 8)",
    descBn: "আমন্ত্রণ গ্রহণ/প্রত্যাহার, চ্যাপেরন ও অভিভাবক সম্মতি স্ট্যাটাস।",
    descEn: "Accept/withdraw assignments and track safeguarding status.",
    dest: "/scribe",
    icon: Users,
  },
  {
    role: "AUTHORITY",
    email: "authority@shrutisathi.demo",
    titleBn: "পরীক্ষা কর্তৃপক্ষ (Authority)",
    titleEn: "Exam Authority Demo",
    descBn: "অনুমোদন/বাতিল সিদ্ধান্ত, কেন্দ্র অবহিতকরণ ও অডিট ট্রেইল।",
    descEn: "Approve/reject nominations with reasons, notify centres & audit.",
    dest: "/authority",
    icon: ShieldCheck,
  },
];

export default function LoginPage() {
  const router = useRouter();
  const { lang, refreshUser, announce } = useApp();
  const isBn = lang === "bn";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const performLogin = async (loginEmail: string, loginPass: string, redirectTo?: string) => {
    setError(null);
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
      setError(e instanceof ApiClientError ? e.message : "Login failed. Make sure the backend is running.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void performLogin(email, password);
  };

  return (
    <div className="mx-auto grid max-w-5xl gap-8 py-6 lg:grid-cols-12">
      <div className="glass-card p-6 sm:p-8 lg:col-span-5">
        <div className="mb-5 flex items-center gap-2 text-teal-300">
          <KeyRound className="h-5 w-5" aria-hidden="true" />
          <span className="text-xs font-semibold uppercase tracking-wider">
            {isBn ? "সিকিউর সেশন লগইন" : "Secure Session Login"}
          </span>
        </div>
        <h1 className="text-2xl font-bold">{isBn ? "শ্রুতিসাথীতে লগইন করুন" : "Sign in to ShrutiSathi"}</h1>
        <p className="mt-1.5 text-sm text-[var(--color-text-secondary)]">
          {isBn
            ? "HttpOnly সেশন কুকি ব্যবহার করা হয়; ব্রাউজারে কোনো টোকেন লোকালস্টোরেজে রাখা হয় না।"
            : "Uses HttpOnly server-side session cookies; no bearer tokens are stored in localStorage."}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-email" className="mb-1.5 block text-sm font-semibold">
              {isBn ? "ইমেইল" : "Email"}
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-field"
              placeholder="examinee@shrutisathi.demo"
            />
          </div>
          <div>
            <label htmlFor="login-password" className="mb-1.5 block text-sm font-semibold">
              {isBn ? "পাসওয়ার্ড" : "Password"}
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field"
              placeholder="DemoPass@2026"
            />
          </div>

          {error && (
            <div role="alert" className="rounded-xl border border-red-400/40 bg-red-500/10 p-3 text-sm text-red-200">
              {error}
            </div>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? (isBn ? "লগইন হচ্ছে..." : "Signing in...") : isBn ? "লগইন করুন" : "Sign In"}
          </button>
        </form>
      </div>

      <div className="space-y-4 lg:col-span-7">
        <div className="glass-card p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">
              {isBn ? "জাজদের জন্য ওয়ান-ক্লিক ডেমো অ্যাকাউন্ট" : "One-Click Judge Demo Access"}
            </h2>
            <span className="rounded-full bg-amber-400/15 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
              DEMO DATA
            </span>
          </div>
          <p className="mt-1.5 text-sm text-[var(--color-text-secondary)]">
            {isBn
              ? "কোনো রেজিস্ট্রেশন বা OTP ছাড়াই প্রতিটি রোল তাৎক্ষণিক টেস্ট করুন। পাসওয়ার্ড: DemoPass@2026"
              : "Test every role instantly without registration or email verification. Password: DemoPass@2026"}
          </p>

          <div className="mt-5 grid gap-3">
            {DEMO_ACCOUNTS.map((acc) => {
              const Icon = acc.icon;
              return (
                <button
                  key={acc.role}
                  type="button"
                  disabled={loading}
                  onClick={() => void performLogin(acc.email, "DemoPass@2026", acc.dest)}
                  className="flex w-full items-start gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-4 text-left transition hover:border-teal-400/50 hover:bg-[var(--color-surface-hover)]"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-500/15 text-teal-300">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-[var(--color-text-primary)]">
                        {isBn ? acc.titleBn : acc.titleEn}
                      </span>
                      <code className="rounded bg-black/25 px-2 py-0.5 text-xs text-teal-300">
                        {acc.email}
                      </code>
                    </div>
                    <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
                      {isBn ? acc.descBn : acc.descEn}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
