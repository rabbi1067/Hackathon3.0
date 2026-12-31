"use client";

import NextImage from "next/image";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  Award,
  Mic,
  Printer,
  QrCode,
  Volume2,
} from "lucide-react";
import { useApp } from "@/shared/components/AppContext";
import { DashboardShell } from "@/components/DashboardShell";
import { BrandLogo } from "@/components/BrandLogo";
import {
  LiveCentreDirectory,
  LiveNoticeBoard,
  LivePolicySimulator,
} from "@/components/LiveDirectoryTools";

export default function FeaturesPage() {
  const { lang, user } = useApp();
  const isBn = lang === "bn";
  const t = (bn: string, en: string) => (isBn ? bn : en);
  const [activeHash, setActiveHash] = useState("");

  useEffect(() => {
    const scrollToHash = () => {
      const id = window.location.hash.replace(/^#/, "");
      setActiveHash(id);
      if (!id) return;
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    const timer = window.setTimeout(scrollToHash, 80);
    window.addEventListener("hashchange", scrollToHash);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("hashchange", scrollToHash);
    };
  }, []);

  /* QR preview (zero-PII sample pass) */
  const [qr, setQr] = useState("");
  useEffect(() => {
    const payload = JSON.stringify({
      v: 1,
      status: "APPROVED",
      extraMinutes: 45,
      policy: "2025.1-BD",
      preview: true,
    });
    QRCode.toDataURL(payload, { width: 200, margin: 1 })
      .then(setQr)
      .catch(() => setQr(""));
  }, []);

  /* Voice intake draft (browser Web Speech API) */
  const [voiceText, setVoiceText] = useState("");
  const [listening, setListening] = useState(false);
  const startVoice = () => {
    const w = window as unknown as {
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void;
        onend: () => void;
        start: () => void;
      };
    };
    if (!w.webkitSpeechRecognition) {
      setVoiceText(
        t(
          "এই ব্রাউজারে ভয়েস ইনপুট নেই — নিচে লিখে দিন।",
          "Browser speech recognition unavailable — type your draft below."
        )
      );
      return;
    }
    const rec = new w.webkitSpeechRecognition();
    rec.lang = isBn ? "bn-BD" : "en-US";
    setListening(true);
    rec.onresult = (e) => setVoiceText(e.results[0][0].transcript);
    rec.onend = () => setListening(false);
    rec.start();
  };

  /* Dictation pacing trainer */
  const [rate, setRate] = useState(1);
  const speakPace = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(
      t(
        "প্রশ্ন ১: একটি সমকোণী ত্রিভুজের অতিভুজ ৫ সেমি এবং ভূমি ৩ সেমি হলে লম্বের দৈর্ঘ্য নির্ণয় করো।",
        "Question 1: If a right triangle has hypotenuse 5 cm and base 3 cm, calculate the perpendicular height."
      )
    );
    u.lang = isBn ? "bn-BD" : "en-US";
    u.rate = rate;
    window.speechSynthesis.speak(u);
  };

  const nav = [
    ["policy", t("পলিসি সিমুলেটর", "Policy Simulator")],
    ["notice", t("পরীক্ষার নোটিশ", "Notices")],
    ["centres", t("কেন্দ্রের সুবিধা", "Centre Access")],
    ["certificate", t("ECA সনদ", "Certificate")],
    ["qr", t("QR পাস", "QR Pass")],
    ["pacing", t("ডিকটেশন গতি", "Dictation Pace")],
    ["voice", t("ভয়েস ড্রাফট", "Voice Draft")],
  ] as const;

  const content = (
    <div className="space-y-6 py-2 sm:py-3">
      {/* Crisp Minimal Quick-Jump Bar */}
      <nav aria-label={t("টুলস তালিকা", "Tools navigation")} className="flex flex-wrap gap-1.5">
        {nav.map(([id, label]) => (
          <a
            key={id}
            href={`#${id}`}
            onClick={() => setActiveHash(id)}
            aria-current={activeHash === id ? "true" : undefined}
            className={`${
              activeHash === id ? "btn-primary" : "btn-secondary"
            } min-h-9 rounded-full px-3.5 py-1.5 text-xs`}
          >
            {label}
          </a>
        ))}
      </nav>

      {/* 1. LIVE POLICY SIMULATOR */}
      <LivePolicySimulator />

      {/* 2. LIVE DB-BACKED EXAM NOTICES & READER */}
      <LiveNoticeBoard />

      {/* 3. LIVE DB-BACKED CENTRE ACCESSIBILITY DIRECTORY */}
      <LiveCentreDirectory />

      {/* 4. FORMAL PRINTABLE ECA VOLUNTEER CERTIFICATE */}
      <section id="certificate" className="saas-card scroll-mt-24 space-y-4 p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--color-warning-bg)] text-[var(--color-warning)]">
              <Award className="h-4 w-4" aria-hidden="true" />
            </span>
            <h2 className="text-lg font-bold sm:text-xl">
              {t("স্বেচ্ছাসেবক ECA সনদ", "Volunteer ECA Certificate")}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-secondary no-print px-3.5 py-1.5 text-xs"
          >
            <Printer className="h-3.5 w-3.5" /> {t("প্রিন্ট / PDF", "Print / PDF")}
          </button>
        </div>

        <div className="relative overflow-hidden rounded-2xl border-2 border-[#f5b82e]/70 bg-[var(--color-bg-elevated)] p-6 text-center shadow-inner sm:p-10">
          <div className="mx-auto flex max-w-xl flex-col items-center">
            <BrandLogo size={46} />
            <div className="mt-3 text-[11px] font-bold uppercase tracking-[0.24em] text-[var(--color-brand-primary)]">
              ShrutiSathi · Certificate of Service
            </div>
            <h3 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
              {user?.role === "SCRIBE"
                ? user.fullName.replace(/\s*\([^)]*\)/g, "").replace(/\s*—.*/, "")
                : t("স্বেচ্ছাসেবক শ্রুতিলিপিকার", "Volunteer Scribe Recipient")}
            </h3>
            <p className="mt-2 max-w-md text-xs leading-relaxed text-[var(--color-text-secondary)] sm:text-sm">
              {t(
                "দৃষ্টিপ্রতিবন্ধী ও লেখা-সহায়তা প্রয়োজন এমন পরীক্ষার্থীদের জন্য নীতিমালা-সম্মত শ্রুতিলিখন সহায়তা প্রদানের স্বীকৃতিস্বরূপ।",
                "In recognition of verified, policy-compliant scribe support provided for accessible examinations in Bangladesh."
              )}
            </p>
            <div className="mt-6 grid w-full max-w-md grid-cols-3 gap-3 border-t border-[var(--color-border)] pt-4 text-xs">
              <div>
                <div className="text-[10px] font-semibold uppercase text-[var(--color-text-muted)]">{t("নীতিমালা", "Policy")}</div>
                <div className="mt-0.5 font-bold">2025.1-BD</div>
              </div>
              <div>
                <div className="text-[10px] font-semibold uppercase text-[var(--color-text-muted)]">{t("ধরন", "Status")}</div>
                <div className="mt-0.5 font-bold text-[var(--color-success)]">Preview Draft</div>
              </div>
              <div>
                <div className="text-[10px] font-semibold uppercase text-[var(--color-text-muted)]">{t("বর্ষ", "Year")}</div>
                <div className="mt-0.5 font-bold">2026</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. COMPACT ASSISTIVE TRIO (QR Pass, Dictation Pace, Voice Draft) */}
      <div className="grid gap-6 lg:grid-cols-3">
        <section id="qr" className="saas-card flex flex-col items-center justify-between scroll-mt-24 p-6 text-center">
          <div>
            <div className="mx-auto inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--color-success-bg)] text-[var(--color-brand-primary)]">
              <QrCode className="h-4 w-4" aria-hidden="true" />
            </div>
            <h2 className="mt-2.5 text-base font-bold">{t("জিরো-PII QR পাস", "Zero-PII QR Pass")}</h2>
            <p className="mt-1 text-xs text-[var(--color-text-muted)]">
              {t("অনুমোদিত আবেদনে কোনো ব্যক্তিগত তথ্য ছাড়াই পাস।", "Sample preview — zero personal identity exposed.")}
            </p>
          </div>
          {qr && (
            <div className="mt-4 rounded-2xl border border-[var(--color-border)] bg-white p-3 shadow-sm">
              <NextImage unoptimized width={160} height={160} src={qr} alt="Zero-PII exam pass QR preview" />
            </div>
          )}
          <span className="status-badge status-warning mt-4 text-[10px]">
            {t("অনুমোদনের পর সাইনড QR ইস্যু হয়", "Signed QR issued on approval")}
          </span>
        </section>

        <section id="pacing" className="saas-card flex flex-col justify-between scroll-mt-24 p-6">
          <div>
            <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--color-success-bg)] text-[var(--color-brand-primary)]">
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            </div>
            <h2 className="mt-2.5 text-base font-bold">{t("ডিকটেশন গতি অনুশীলন", "Dictation Pace")}</h2>
            <p className="mt-1 text-xs text-[var(--color-text-muted)]">
              {t("পরীক্ষার্থী ও শ্রুতিলিপিকারের পড়ার গতি মিলিয়ে নিন।", "Align speaking speed between examinee and scribe.")}
            </p>
            <div className="mt-4 flex gap-2">
              {[0.75, 1, 1.25].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRate(r)}
                  className={`${rate === r ? "btn-primary" : "btn-secondary"} flex-1 py-1.5 text-xs`}
                >
                  {r}×
                </button>
              ))}
            </div>
          </div>
          <button type="button" onClick={speakPace} className="btn-primary mt-5 w-full py-2 text-xs">
            <Volume2 className="h-4 w-4" /> {t("নমুনা প্রশ্ন শুনুন", "Play sample question")}
          </button>
        </section>

        <section id="voice" className="saas-card flex flex-col justify-between scroll-mt-24 p-6">
          <div>
            <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--color-success-bg)] text-[var(--color-brand-primary)]">
              <Mic className="h-4 w-4" aria-hidden="true" />
            </div>
            <h2 className="mt-2.5 text-base font-bold">{t("ভয়েস আবেদন ড্রাফট", "Voice Request Draft")}</h2>
            <textarea
              rows={3}
              value={voiceText}
              onChange={(e) => setVoiceText(e.target.value)}
              placeholder={t("কথা বলে বা লিখে ড্রাফট তৈরি করুন…", "Dictate or type a draft note…")}
              className="input-field mt-3 text-xs"
            />
          </div>
          <button
            type="button"
            onClick={startVoice}
            className="btn-primary mt-4 w-full py-2 text-xs"
          >
            <Mic className="h-4 w-4" /> {listening ? t("শুনছি…", "Listening…") : t("ভয়েস শুরু করুন", "Start dictation")}
          </button>
        </section>
      </div>
    </div>
  );

  if (user) {
    return (
      <DashboardShell
        title={t("টুলস ও সুবিধা", "Tools & Resources")}
        subtitle={t("লাইভ পলিসি সিমুলেটর, নোটিশ, কেন্দ্র ও সহায়ক টুলস", "Live policy engine, notices, centres & assistive tools")}
      >
        {content}
      </DashboardShell>
    );
  }
  return content;
}
