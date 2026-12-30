"use client";

import Link from "next/link";
import { Contrast, Globe, Moon, Sun, Type, UserCircle2 } from "lucide-react";
import { useApp } from "@/shared/components/AppContext";
import { DashboardShell } from "@/components/DashboardShell";

export default function SettingsPage() {
  const { lang, setLang, theme, setTheme, fontScale, setFontScale, user } = useApp();
  const isBn = lang === "bn";

  return (
    <DashboardShell
      title={isBn ? "সেটিংস ও অ্যাক্সেসিবিলিটি" : "Settings & Accessibility"}
      subtitle={isBn ? "থিম, ভাষা এবং ফন্ট সাইজ পছন্দমতো সাজিয়ে নিন" : "Customize theme, language & WCAG reading preferences"}
    >
      <div className="grid w-full gap-6 lg:grid-cols-2">
        {/* Theme Selector */}
        <section className="saas-card space-y-4 p-6">
          <h2 className="flex items-center gap-2 text-base font-bold">
            <Moon className="h-4 w-4 text-[var(--color-brand-primary)]" />
            <span>{isBn ? "ডিসপ্লে থিম" : "Display Theme"}</span>
          </h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {([
              { id: "dark", label: "Dark Forest", icon: Moon },
              { id: "light", label: "Warm Cream", icon: Sun },
              { id: "high-contrast", label: "High Contrast", icon: Contrast },
            ] as const).map((t) => {
              const Icon = t.icon;
              const active = theme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTheme(t.id)}
                  className={`flex flex-col items-center gap-2 rounded-xl border p-4 text-xs font-semibold transition ${
                    active
                      ? "border-[var(--color-brand-primary)] bg-[var(--color-success-bg)] text-[var(--color-brand-primary)]"
                      : "border-[var(--color-border)] bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)]"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Language & Font Scale */}
        <section className="saas-card space-y-5 p-6">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Globe className="h-4 w-4 text-[var(--color-brand-primary)]" />
              <span>{isBn ? "ভাষা" : "Language"}</span>
            </h2>
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => setLang("bn")} className={lang === "bn" ? "btn-primary text-xs" : "btn-secondary text-xs"}>বাংলা (Bangla)</button>
              <button type="button" onClick={() => setLang("en")} className={lang === "en" ? "btn-primary text-xs" : "btn-secondary text-xs"}>English</button>
            </div>
          </div>

          <div className="border-t border-[var(--color-border)] pt-4">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Type className="h-4 w-4 text-[var(--color-brand-primary)]" />
              <span>{isBn ? `লেখার আকার (${Math.round(fontScale * 100)}%)` : `Text Size (${Math.round(fontScale * 100)}%)`}</span>
            </h2>
            <input
              type="range"
              min={0.9}
              max={1.4}
              step={0.1}
              value={fontScale}
              onChange={(e) => setFontScale(Number(e.target.value))}
              className="mt-3 w-full accent-[var(--color-brand-primary)]"
            />
          </div>
        </section>

        {/* Quick Link to Profile */}
        {user && (
          <section className="saas-card flex flex-wrap items-center justify-between gap-4 p-6 lg:col-span-2">
            <div className="flex items-center gap-3">
              <UserCircle2 className="h-10 w-10 text-[var(--color-brand-primary)]" />
              <div>
                <div className="font-bold">{user.fullName}</div>
                <div className="text-xs text-[var(--color-text-muted)]">{user.email} • {user.role}</div>
              </div>
            </div>
            <Link href="/profile" className="btn-primary text-xs">
              {isBn ? "প্রোফাইল ও ছবি ম্যানেজ করুন" : "Manage Profile & Photo"}
            </Link>
          </section>
        )}
      </div>
    </DashboardShell>
  );
}
