"use client";

import Link from "next/link";
import { Contrast, Globe, Lock, Moon, RotateCcw, Sun, Type, UserCircle2 } from "lucide-react";
import { useApp } from "@/shared/components/AppContext";
import { useToast } from "@/components/ToastProvider";
import { DashboardShell } from "@/components/DashboardShell";

export default function SettingsPage() {
  const { lang, setLang, theme, setTheme, fontScale, setFontScale, user } = useApp();
  const { pushToast } = useToast();
  const isBn = lang === "bn";

  const resetDefaults = () => {
    setTheme("light");
    setFontScale(1.0);
    setLang("en");
    pushToast("Preferences reset to defaults.", "success");
  };

  return (
    <DashboardShell title={isBn ? "সেটিংস" : "Settings"}>
      <div className="space-y-6">
        {!user && (
          <section className="saas-card flex flex-wrap items-center justify-between gap-3 border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] p-5 text-sm">
            <span>{isBn ? "আপনি লগইন করেননি। থিম ও ভাষা বদলানো যাবে, কিন্তু প্রোফাইল ও ড্যাশবোর্ডের জন্য লগইন লাগবে।" : "You are not signed in. Theme and language still work, but profile and dashboard need sign-in."}</span>
            <Link href="/login" className="btn-primary px-4 py-2 text-xs">{isBn ? "লগইন করুন" : "Sign in"}</Link>
          </section>
        )}
        {/* Account Summary Row */}
        {user && (
          <section className="saas-card flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="flex items-center gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--color-brand-primary)] text-sm font-bold text-[var(--color-brand-primary-text)]">
                {(user.fullName?.[0] ?? user.email?.[0] ?? "U").toUpperCase()}
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate font-bold">{user.fullName}</span>
                  <span className="status-badge status-success text-[10px]">{user.role}</span>
                </div>
                <div className="mt-0.5 flex items-center gap-1 text-xs text-[var(--color-text-muted)]">
                  <Lock className="h-3 w-3" />
                  <span className="truncate">{user.email}</span>
                </div>
              </div>
            </div>
            <Link href="/profile" className="btn-secondary px-4 py-2 text-xs">
              <UserCircle2 className="h-4 w-4" />
              <span>{isBn ? "প্রোফাইল" : "Edit Profile"}</span>
            </Link>
          </section>
        )}

        {/* Standard Settings Rows */}
        <section className="saas-card divide-y divide-[var(--color-border)] overflow-hidden">
          {/* Appearance */}
          <div className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <h2 className="text-sm font-bold">{isBn ? "থিম" : "Appearance"}</h2>
              <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
                {isBn ? "পছন্দের রঙের মোড নির্বাচন করুন" : "Choose interface theme"}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {([
                { id: "light", label: "Light", icon: Sun },
                { id: "dark", label: "Dark", icon: Moon },
                { id: "high-contrast", label: "Contrast", icon: Contrast },
              ] as const).map((t) => {
                const Icon = t.icon;
                const active = theme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTheme(t.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                      active
                        ? "border-[var(--color-brand-primary)] bg-[var(--color-brand-primary)] text-[var(--color-brand-primary-text)]"
                        : "border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)] hover:border-[var(--color-brand-primary)]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Language */}
          <div className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="flex items-start gap-2.5">
              <Globe className="mt-0.5 h-4 w-4 text-[var(--color-brand-primary)]" />
              <div>
                <h2 className="text-sm font-bold">{isBn ? "ভাষা" : "Language"}</h2>
                <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
                  {isBn ? "অ্যাপের ভাষা পরিবর্তন করুন" : "Interface display language"}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setLang("en")} className={lang === "en" ? "btn-primary px-4 py-1.5 text-xs" : "btn-secondary px-4 py-1.5 text-xs"}>
                English
              </button>
              <button type="button" onClick={() => setLang("bn")} className={lang === "bn" ? "btn-primary px-4 py-1.5 text-xs" : "btn-secondary px-4 py-1.5 text-xs"}>
                বাংলা
              </button>
            </div>
          </div>

          {/* Text Scale */}
          <div className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="flex items-start gap-2.5">
              <Type className="mt-0.5 h-4 w-4 text-[var(--color-brand-primary)]" />
              <div>
                <h2 className="text-sm font-bold">
                  {isBn ? "লেখার আকার" : "Text size"}
                  <span className="ml-2 rounded-full bg-[var(--color-bg-elevated)] px-2 py-0.5 font-mono text-[11px] font-semibold">
                    {Math.round(fontScale * 100)}%
                  </span>
                </h2>
                <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
                  {isBn ? "পড়ার সুবিধার্থে ফন্ট বড় বা ছোট করুন" : "Scale UI font size for readability"}
                </p>
              </div>
            </div>
            <div className="flex w-full max-w-xs items-center gap-3">
              <span className="text-xs font-bold text-[var(--color-text-muted)]">A-</span>
              <input
                type="range"
                min={0.9}
                max={1.3}
                step={0.1}
                value={fontScale}
                onChange={(e) => setFontScale(Number(e.target.value))}
                aria-label="Text size"
                className="flex-1 accent-[var(--color-brand-primary)]"
              />
              <span className="text-sm font-bold text-[var(--color-text-muted)]">A+</span>
            </div>
          </div>

          {/* Reset */}
          <div className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <h2 className="text-sm font-bold">{isBn ? "ডিফল্ট রিসেট" : "Reset preferences"}</h2>
              <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
                {isBn ? "থিম, ভাষা ও ফন্ট সাইজ ডিফল্টে ফিরিয়ে আনুন" : "Restore default theme, language and text size"}
              </p>
            </div>
            <button type="button" onClick={resetDefaults} className="btn-secondary px-3.5 py-1.5 text-xs">
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{isBn ? "রিসেট" : "Reset"}</span>
            </button>
          </div>
        </section>
      </div>
    </DashboardShell>
  );
}
