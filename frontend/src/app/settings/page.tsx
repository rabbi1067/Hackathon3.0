"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlignLeft,
  Contrast,
  Eye,
  Globe,
  Lock,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
  Type,
  Underline,
  UserCircle2,
  Volume2,
} from "lucide-react";
import { useApp } from "@/shared/components/AppContext";
import { useToast } from "@/components/ToastProvider";
import { DashboardShell } from "@/components/DashboardShell";
import { ConfirmDeleteModal } from "@/components/ConfirmDeleteModal";

export default function SettingsPage() {
  const { lang, setLang, theme, setTheme, fontScale, setFontScale, user, authLoading } = useApp();
  const { pushToast } = useToast();
  const isBn = lang === "bn";

  const { lineSpacing, setLineSpacing, reduceMotion, setReduceMotion, wideLetters, setWideLetters, boldText, setBoldText, strongFocus, setStrongFocus, underlineLinks, setUnderlineLinks } = useApp();
  const [speaking, setSpeaking] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const toggleVoiceTest = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      pushToast(isBn ? "এই ব্রাউজারে ভয়েস সাপোর্ট নেই।" : "Speech synthesis unavailable in this browser.", "warning");
      return;
    }
    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const u = new SpeechSynthesisUtterance(
      isBn
        ? "শ্রুতিসাথীতে স্বাগতম। আপনার পঠন ও অ্যাক্সেসিবিলিটি সেটিংস সচল আছে।"
        : "Welcome to ShrutiSathi. Your reading and accessibility preferences are active."
    );
    u.lang = isBn ? "bn-BD" : "en-US";
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(u);
  };

  const resetDefaults = () => {
    setTheme("dark");
    setFontScale(1.0);
    setLang("en");
    setLineSpacing(false);
    setReduceMotion(false);
    setWideLetters(false);
    setBoldText(false);
    setStrongFocus(false);
    setUnderlineLinks(false);
    pushToast(isBn ? "সব সেটিংস ডিফল্টে ফিরে গেছে।" : "All preferences reset to defaults.", "success");
  };

  const ToggleRow = ({
    icon: Icon,
    title,
    desc,
    checked,
    onChange,
  }: {
    icon: typeof Eye;
    title: string;
    desc: string;
    checked: boolean;
    onChange: (next: boolean) => void;
  }) => (
    <div className="flex items-center justify-between gap-4 p-5">
      <div className="flex items-start gap-2.5">
        <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-brand-primary)]" aria-hidden="true" />
        <div>
          <h3 className="text-sm font-bold">{title}</h3>
          <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">{desc}</p>
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-label={title}
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full border transition ${
          checked
            ? "border-[var(--color-brand-primary)] bg-[var(--color-brand-primary)]"
            : "border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)]"
        }`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${
            checked ? "left-6" : "left-0.5"
          }`}
        />
      </button>
    </div>
  );

  return (
    <DashboardShell
      title={isBn ? "সেটিংস ও অ্যাক্সেসিবিলিটি" : "Settings & Accessibility"}
      subtitle={isBn ? "থিম, ভাষা ও পড়ার সুবিধা" : "Theme, language & reading"}
    >
      <div className="space-y-6">
        {!authLoading && !user && (
          <section className="saas-card flex flex-wrap items-center justify-between gap-3 border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] p-5 text-sm">
            <span>{isBn ? "এই ডিভাইসে সেভ থাকবে।" : "Saved on this device."}</span>
            <Link href="/login" className="btn-primary px-4 py-2 text-xs">{isBn ? "লগইন করুন" : "Sign in"}</Link>
          </section>
        )}

        {user && (
          <section className="saas-card flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="flex items-center gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--color-brand-primary)] text-sm font-bold text-[var(--color-brand-primary-text)]">
                {(user.fullName?.[0] ?? user.email?.[0] ?? "U").toUpperCase()}
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate font-bold">{user.fullName}</span>
                  <span className="status-badge status-success text-[10px]">{user.role === "SUPER_ADMIN" ? "Super Admin" : user.role}</span>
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

        {/* Section 1: Display & Language */}
        <section className="saas-card divide-y divide-[var(--color-border)] overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <h2 className="text-sm font-bold">{isBn ? "থিম" : "Appearance"}</h2>
              <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
                {isBn ? "লাইট, ডার্ক বা হাই কনট্রাস্ট" : "Light, Dark, or High Contrast"}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {([
                { id: "light", label: isBn ? "লাইট" : "Light", icon: Sun },
                { id: "dark", label: isBn ? "ডার্ক" : "Dark", icon: Moon },
                { id: "high-contrast", label: isBn ? "হাই কনট্রাস্ট" : "High Contrast", icon: Contrast },
              ] as const).map((item) => {
                const Icon = item.icon;
                const active = theme === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTheme(item.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                      active
                        ? "border-[var(--color-brand-primary)] bg-[var(--color-brand-primary)] text-[var(--color-brand-primary-text)]"
                        : "border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)] hover:border-[var(--color-brand-primary)]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="flex items-start gap-2.5">
              <Globe className="mt-0.5 h-4 w-4 text-[var(--color-brand-primary)]" />
              <div>
                <h2 className="text-sm font-bold">{isBn ? "ভাষা" : "Language"}</h2>
                <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
                  {isBn ? "ইংরেজি বা বাংলা" : "English or Bangla"}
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

          <div className="space-y-3 p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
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
                    {isBn ? "৯০%–১৫০%" : "90%–150% scale"}
                  </p>
                </div>
              </div>
              <div className="flex w-full max-w-xs items-center gap-3">
                <span className="text-xs font-bold text-[var(--color-text-muted)]">A-</span>
                <input
                  type="range"
                  min={0.9}
                  max={1.5}
                  step={0.1}
                  value={fontScale}
                  onChange={(e) => setFontScale(Number(e.target.value))}
                  aria-label="Text size"
                  className="flex-1 accent-[var(--color-brand-primary)]"
                />
                <span className="text-sm font-bold text-[var(--color-text-muted)]">A+</span>
              </div>
            </div>
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-3 text-sm">
              {isBn
                ? "প্রিভিউ: আপনার কথা, সাথীর কলম।"
                : "Preview: Equal access to every examination."}
            </div>
          </div>
        </section>

        {/* Section 2: Reading & Assistive Controls */}
        <section className="saas-card divide-y divide-[var(--color-border)] overflow-hidden">
          <ToggleRow
            icon={AlignLeft}
            title={isBn ? "লাইনের ফাঁক বাড়ান" : "Relaxed line spacing"}
            desc={isBn ? "পড়ার সুবিধা" : "Extra line height"}
            checked={lineSpacing}
            onChange={setLineSpacing}
          />
          <ToggleRow
            icon={Type}
            title={isBn ? "অক্ষরের মাঝে ফাঁক" : "Wide letter spacing"}
            desc={isBn ? "স্পষ্ট অক্ষর" : "Clearer character spacing"}
            checked={wideLetters}
            onChange={setWideLetters}
          />
          <ToggleRow
            icon={Eye}
            title={isBn ? "গাঢ় ফন্ট" : "Medium font weight"}
            desc={isBn ? "সহজে পড়ার জন্য" : "Thicker body text"}
            checked={boldText}
            onChange={setBoldText}
          />
          <ToggleRow
            icon={Sparkles}
            title={isBn ? "অ্যানিমেশন কমান" : "Reduce motion"}
            desc={isBn ? "কম মুভমেন্ট" : "Less animation"}
            checked={reduceMotion}
            onChange={setReduceMotion}
          />
          <ToggleRow
            icon={Eye}
            title={isBn ? "শক্তিশালী ফোকাস রিং" : "Enhanced focus ring"}
            desc={isBn ? "স্পষ্ট Tab আউটলাইন" : "Clear keyboard outline"}
            checked={strongFocus}
            onChange={setStrongFocus}
          />
          <ToggleRow
            icon={Underline}
            title={isBn ? "সব লিংকে আন্ডারলাইন" : "Underline links"}
            desc={isBn ? "লিংক চিনতে সহজ" : "Always underline links"}
            checked={underlineLinks}
            onChange={setUnderlineLinks}
          />
          <div className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="flex items-start gap-2.5">
              <Volume2 className="mt-0.5 h-4 w-4 text-[var(--color-brand-primary)]" />
              <div>
                <h3 className="text-sm font-bold">{isBn ? "ভয়েস পরীক্ষা" : "Speech test"}</h3>
                <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
                  {isBn ? "ব্রাউজার ভয়েস চেক" : "Built-in voice"}
                </p>
              </div>
            </div>
            <button type="button" onClick={toggleVoiceTest} className="btn-secondary px-4 py-1.5 text-xs">
              <Volume2 className="h-3.5 w-3.5" />
              <span>{speaking ? (isBn ? "থামুন" : "Stop") : (isBn ? "শুনুন" : "Test Voice")}</span>
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <h3 className="text-sm font-bold">{isBn ? "ডিফল্ট রিসেট" : "Reset preferences"}</h3>
              <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
                {isBn ? "সব সেটিংস রিসেট করুন" : "Restore defaults"}
              </p>
            </div>
            <button type="button" onClick={() => setConfirmResetOpen(true)} className="btn-secondary px-3.5 py-1.5 text-xs">
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{isBn ? "রিসেট" : "Reset"}</span>
            </button>
          </div>
        </section>
      </div>
      <ConfirmDeleteModal
        open={confirmResetOpen}
        isBn={isBn}
        title={isBn ? "সব সেটিংস রিসেট করুন" : "Reset all preferences"}
        itemLabel={isBn ? "থিম, ভাষা ও অ্যাক্সেসিবিলিটি সেটিংস" : "Theme, language & accessibility settings"}
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          resetDefaults();
          setConfirmResetOpen(false);
        }}
      />
    </DashboardShell>
  );
}
