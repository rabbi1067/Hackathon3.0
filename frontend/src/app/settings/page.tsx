"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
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

export default function SettingsPage() {
  const { lang, setLang, theme, setTheme, fontScale, setFontScale, user } = useApp();
  const { pushToast } = useToast();
  const isBn = lang === "bn";

  const [lineSpacing, setLineSpacing] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [wideLetters, setWideLetters] = useState(false);
  const [boldText, setBoldText] = useState(false);
  const [strongFocus, setStrongFocus] = useState(false);
  const [underlineLinks, setUnderlineLinks] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    try {
      setLineSpacing(localStorage.getItem("ss-spacing") === "true");
      setReduceMotion(localStorage.getItem("ss-motion") === "true");
      setWideLetters(localStorage.getItem("ss-letters") === "true");
      setBoldText(localStorage.getItem("ss-weight") === "true");
      setStrongFocus(localStorage.getItem("ss-focus") === "true");
      setUnderlineLinks(localStorage.getItem("ss-links") === "true");
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.spacing = String(lineSpacing);
    root.dataset.motion = String(reduceMotion);
    root.dataset.letters = String(wideLetters);
    root.dataset.weight = String(boldText);
    root.dataset.focusStrong = String(strongFocus);
    root.dataset.links = String(underlineLinks);
    try {
      localStorage.setItem("ss-spacing", String(lineSpacing));
      localStorage.setItem("ss-motion", String(reduceMotion));
      localStorage.setItem("ss-letters", String(wideLetters));
      localStorage.setItem("ss-weight", String(boldText));
      localStorage.setItem("ss-focus", String(strongFocus));
      localStorage.setItem("ss-links", String(underlineLinks));
    } catch {
      // ignore storage errors
    }
  }, [lineSpacing, reduceMotion, wideLetters, boldText, strongFocus, underlineLinks]);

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
      subtitle={isBn ? "থিম, ভাষা ও পড়ার সুবিধা পছন্দমতো সাজিয়ে নিন" : "Theme, language & reading comfort preferences"}
    >
      <div className="space-y-6">
        {!user && (
          <section className="saas-card flex flex-wrap items-center justify-between gap-3 border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] p-5 text-sm">
            <span>{isBn ? "আপনি লগইন করেননি। থিম ও ভাষা বদলানো যাবে, তবে প্রোফাইলের জন্য লগইন লাগবে।" : "Not signed in. Local preferences still save automatically."}</span>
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

        {/* Section 1: Display & Language */}
        <section className="saas-card divide-y divide-[var(--color-border)] overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <h2 className="text-sm font-bold">{isBn ? "থিম (Day / Night / Contrast)" : "Appearance"}</h2>
              <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
                {isBn ? "হেডারের বাটন শুধু Day ও Night বদলায়; High Contrast এখানে আছে।" : "Header toggles Day/Night only. High Contrast is available here."}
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
                  {isBn ? "পুরো অ্যাপের ভাষা পরিবর্তন করুন" : "Switch between English and Bangla"}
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
                    {isBn ? "৯০% থেকে ১৫০% পর্যন্ত স্কেল করুন" : "Scale interface font from 90% to 150%"}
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
                ? "লাইভ প্রিভিউ: আপনার কথা, সাথীর কলম — পরীক্ষায় সমান সুযোগ।"
                : "Live preview: Equal access to every examination with clear, readable typography."}
            </div>
          </div>
        </section>

        {/* Section 2: Reading & Assistive Controls */}
        <section className="saas-card divide-y divide-[var(--color-border)] overflow-hidden">
          <ToggleRow
            icon={AlignLeft}
            title={isBn ? "লাইনের ফাঁক বাড়ান" : "Relaxed line spacing"}
            desc={isBn ? "বাংলা ও ইংরেজি পড়তে সুবিধা করে" : "Adds comfortable vertical space between lines"}
            checked={lineSpacing}
            onChange={setLineSpacing}
          />
          <ToggleRow
            icon={Type}
            title={isBn ? "অক্ষরের মাঝে ফাঁক" : "Wide letter spacing"}
            desc={isBn ? "ডিসলেক্সিয়া বা লো-ভিশন পাঠকদের জন্য সহায়ক" : "Improves character clarity for low-vision reading"}
            checked={wideLetters}
            onChange={setWideLetters}
          />
          <ToggleRow
            icon={Eye}
            title={isBn ? "পড়ার জন্য মাঝারি গাঢ় ফন্ট" : "Medium font weight"}
            desc={isBn ? "পাতলা টেক্সট পড়তে কষ্ট হলে চালু করুন" : "Slightly thickens body text for better legibility"}
            checked={boldText}
            onChange={setBoldText}
          />
          <ToggleRow
            icon={Sparkles}
            title={isBn ? "অ্যানিমেশন কমান" : "Reduce motion"}
            desc={isBn ? "ট্রানজিশন ও মুভমেন্ট কমায়" : "Minimizes animations across the interface"}
            checked={reduceMotion}
            onChange={setReduceMotion}
          />
          <ToggleRow
            icon={Eye}
            title={isBn ? "শক্তিশালী ফোকাস রিং" : "Enhanced keyboard focus"}
            desc={isBn ? "Tab চাপলে বাটন স্পষ্টভাবে হাইলাইট করে" : "Shows thicker high-visibility outline on focus"}
            checked={strongFocus}
            onChange={setStrongFocus}
          />
          <ToggleRow
            icon={Underline}
            title={isBn ? "সব লিংকে আন্ডারলাইন" : "Always underline links"}
            desc={isBn ? "রঙ ছাড়াই লিংক চিনতে সাহায্য করে" : "Makes clickable links identifiable without color alone"}
            checked={underlineLinks}
            onChange={setUnderlineLinks}
          />
          <div className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="flex items-start gap-2.5">
              <Volume2 className="mt-0.5 h-4 w-4 text-[var(--color-brand-primary)]" />
              <div>
                <h3 className="text-sm font-bold">{isBn ? "ভয়েস রিডআউট পরীক্ষা" : "Speech readout test"}</h3>
                <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
                  {isBn ? "ব্রাউজারের বিল্ট-ইন ভয়েস পরীক্ষা করুন" : "Test your browser's built-in screen voice"}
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
                {isBn ? "সব অ্যাক্সেসিবিলিটি ও থিম সেটিংস রিসেট করুন" : "Restore default theme, language and reading settings"}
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
