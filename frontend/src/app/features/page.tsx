"use client";

import NextImage from "next/image";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import QRCode from "qrcode";
import { Award, Mic, Printer, QrCode, Volume2 } from "lucide-react";
import { useApp } from "@/shared/components/AppContext";
import { DashboardShell } from "@/components/DashboardShell";
import { BrandLogo } from "@/components/BrandLogo";
import {
  LiveCentreDirectory,
  LiveNoticeBoard,
  LivePolicySimulator,
} from "@/components/LiveDirectoryTools";

type ToolKey = "policy" | "notice" | "centres" | "certificate" | "qr" | "pacing" | "voice";
const VALID_TOOLS = new Set<ToolKey>(["policy", "notice", "centres", "certificate", "qr", "pacing", "voice"]);

function FeaturesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { lang, user } = useApp();
  const isBn = lang === "bn";
  const t = (bn: string, en: string) => (isBn ? bn : en);

  const rawTool = searchParams?.get("tool") as ToolKey | null;
  const [hashTool, setHashTool] = useState<ToolKey | null>(null);

  useEffect(() => {
    const sync = () => {
      const h = window.location.hash.replace(/^#/, "") as ToolKey;
      setHashTool(VALID_TOOLS.has(h) ? h : null);
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  const defaultTool: ToolKey =
    user?.role === "SCRIBE" ? "notice" : "policy";
  const activeTool: ToolKey =
    rawTool && VALID_TOOLS.has(rawTool)
      ? rawTool
      : hashTool ?? defaultTool;

  const setTool = useCallback(
    (next: ToolKey) => {
      router.replace(`/features?tool=${next}`, { scroll: false });
    },
    [router]
  );

  /* QR preview (zero-PII sample pass) */
  const [qr, setQr] = useState("");
  useEffect(() => {
    if (activeTool !== "qr") return;
    const payload = JSON.stringify({
      v: 1,
      status: "APPROVED",
      extraMinutes: 45,
      policy: "2025.1-BD",
      preview: true,
    });
    QRCode.toDataURL(payload, { width: 220, margin: 1 })
      .then(setQr)
      .catch(() => setQr(""));
  }, [activeTool]);

  /* Voice intake draft */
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

  const meta: Record<ToolKey, { bn: string; en: string; subBn: string; subEn: string }> = {
    policy: {
      bn: "পলিসি সিমুলেটর",
      en: "Policy Simulator",
      subBn: "২০২৫ নীতিমালা ইঞ্জিন দিয়ে লাইভ যোগ্যতা ও অতিরিক্ত সময় হিসাব",
      subEn: "Live eligibility & extra-time calculation via the 2025 policy engine",
    },
    notice: {
      bn: "পরীক্ষার নোটিশ",
      en: "Exam Notices",
      subBn: "সর্বশেষ নির্দেশনা পড়ুন ও ভয়েসে শুনুন",
      subEn: "Browse demo exam notices and listen with built-in speech readout",
    },
    centres: {
      bn: "কেন্দ্রের সুবিধা",
      en: "Centre Access",
      subBn: "র‍্যাম্প, লিফট, নিরিবিলি কক্ষ ও বড় হরফের সুবিধা অনুযায়ী কেন্দ্র খুঁজুন",
      subEn: "Filter exam centres by ramp, lift, quiet room & large-print availability",
    },
    certificate: {
      bn: "ECA সনদ",
      en: "Volunteer ECA Certificate",
      subBn: "প্রিন্ট-রেডি স্বেচ্ছাসেবক সেবার সনদ প্রিভিউ",
      subEn: "Print-ready volunteer service certificate preview",
    },
    qr: {
      bn: "QR পাস",
      en: "Zero-PII QR Pass",
      subBn: "কোনো ব্যক্তিগত তথ্য ছাড়াই অনুমোদনের QR প্রিভিউ",
      subEn: "Approval QR pass preview with zero personal identity exposed",
    },
    pacing: {
      bn: "ডিকটেশন গতি",
      en: "Dictation Pace",
      subBn: "পরীক্ষার্থী ও শ্রুতিলিপিকারের পড়ার গতি অনুশীলন",
      subEn: "Practice dictation speed alignment before exam day",
    },
    voice: {
      bn: "ভয়েস ড্রাফট",
      en: "Voice Request Draft",
      subBn: "কথা বলে বা লিখে আবেদনের খসড়া তৈরি করুন",
      subEn: "Dictate or type your examination support draft",
    },
  };

  // Public visitors see a clean pill switcher; signed-in users navigate strictly
  // via the left sidebar (ZERO duplicate tool buttons inside the page!).
  const publicTabs: Array<[ToolKey, string]> = [
    ["policy", t("পলিসি সিমুলেটর", "Policy Simulator")],
    ["notice", t("পরীক্ষার নোটিশ", "Notices")],
    ["centres", t("কেন্দ্রের সুবিধা", "Centre Access")],
    ["certificate", t("ECA সনদ", "Certificate")],
    ["qr", t("QR পাস", "QR Pass")],
    ["pacing", t("ডিকটেশন গতি", "Dictation Pace")],
    ["voice", t("ভয়েস ড্রাফট", "Voice Draft")],
  ];

  const body = (
    <div className="space-y-5 py-1">
      {!user && (
        <div className="no-print space-y-3 pb-2">
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            {isBn ? meta[activeTool].bn : meta[activeTool].en}
          </h1>
          <nav aria-label={t("টুলস তালিকা", "Tools navigation")} className="flex flex-wrap gap-1.5">
            {publicTabs.map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTool(id)}
                className={`${
                  activeTool === id ? "btn-primary" : "btn-secondary"
                } min-h-11 rounded-full px-3.5 py-1.5 text-xs`}
              >
                {label}
              </button>
            ))}
          </nav>
        </div>
      )}

      {activeTool === "policy" && <LivePolicySimulator />}
      {activeTool === "notice" && <LiveNoticeBoard />}
      {activeTool === "centres" && <LiveCentreDirectory />}

      {activeTool === "certificate" && (
        <section id="certificate" className="space-y-4">
          <div className="no-print flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[var(--color-text-muted)]">
              {t(
                "শুধু এই সনদটি প্রিন্ট বা PDF হিসেবে সংরক্ষণ হবে।",
                "Only the certificate card below will print or save to PDF."
              )}
            </p>
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-primary px-4 py-2 text-xs"
            >
              <Printer className="h-4 w-4" /> {t("সনদ প্রিন্ট / PDF", "Print / Save Certificate PDF")}
            </button>
          </div>

          <div className="print-sheet mx-auto max-w-2xl overflow-hidden rounded-3xl border-2 border-[#f5b82e]/80 bg-[var(--color-surface)] p-8 text-center shadow-lg sm:p-12">
            <div className="mx-auto flex max-w-lg flex-col items-center">
              <BrandLogo size={54} />
              <div className="mt-4 text-[11px] font-bold uppercase tracking-[0.26em] text-[var(--color-brand-primary)]">
                ShrutiSathi · Certificate of Service
              </div>
              <div className="my-4 h-px w-24 bg-[#f5b82e]" aria-hidden="true" />
              <p className="text-xs uppercase tracking-widest text-[var(--color-text-muted)]">
                {t("প্রদান করা হলো", "Presented To")}
              </p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-4xl">
                {user?.role === "SCRIBE"
                  ? user.fullName.replace(/\s*\([^)]*\)/g, "").replace(/\s*—.*/, "")
                  : t("স্বেচ্ছাসেবক শ্রুতিলিপিকার", "Volunteer Scribe Recipient")}
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                {t(
                  "দৃষ্টিপ্রতিবন্ধী ও লেখা-সহায়তা প্রয়োজন এমন পরীক্ষার্থীদের জন্য ২০২৫ নীতিমালা-সম্মত শ্রুতিলিখন সহায়তা প্রদানের স্বীকৃতিস্বরূপ এই সনদ প্রদান করা হলো।",
                  "In recognition of verified, policy-compliant scribe support provided to ensure equal examination access in Bangladesh."
                )}
              </p>
              <div className="mt-8 grid w-full grid-cols-3 gap-4 border-t border-[var(--color-border)] pt-5 text-xs">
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
              <div className="mt-6 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--color-text-muted)]">
                <Award className="h-3.5 w-3.5 text-[#f5b82e]" aria-hidden="true" />
                <span>ShrutiSathi • UN SDG 10, Target 10.2</span>
              </div>
            </div>
          </div>
        </section>
      )}

      {activeTool === "qr" && (
        <section id="qr" className="saas-card mx-auto flex max-w-md flex-col items-center p-8 text-center">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--color-success-bg)] text-[var(--color-brand-primary)]">
            <QrCode className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-3 text-lg font-bold">{t("জিরো-PII QR পাস", "Zero-PII QR Pass")}</h2>
          <p className="mt-1 text-xs text-[var(--color-text-muted)]">
            {t(
              "কোনো নাম, ফোন বা ব্যক্তিগত তথ্য ছাড়াই অনুমোদনের স্ট্যাটাস ও অতিরিক্ত সময় যাচাই।",
              "Encodes approval status and extra-time allowance with zero personal identity."
            )}
          </p>
          {qr && (
            <div className="mt-5 rounded-2xl border border-[var(--color-border)] bg-white p-4 shadow-sm">
              <NextImage unoptimized width={200} height={200} src={qr} alt="Zero-PII exam pass QR preview" />
            </div>
          )}
          <span className="status-badge status-warning mt-5 text-[11px]">
            {t("অনুমোদনের পর সাইনড QR ইস্যু হয়", "Signed QR is issued server-side upon approval")}
          </span>
        </section>
      )}

      {activeTool === "pacing" && (
        <section id="pacing" className="saas-card mx-auto max-w-lg space-y-5 p-8">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-success-bg)] text-[var(--color-brand-primary)]">
              <Volume2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-bold">{t("ডিকটেশন গতি অনুশীলন", "Dictation Pace Trainer")}</h2>
              <p className="text-xs text-[var(--color-text-muted)]">{t("পছন্দের গতি বেছে নিয়ে নমুনা প্রশ্ন শুনুন", "Pick a comfortable speed and play the sample prompt")}</p>
            </div>
          </div>
          <div className="flex gap-2">
            {[0.75, 1, 1.25].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRate(r)}
                className={`${rate === r ? "btn-primary" : "btn-secondary"} flex-1 py-2 text-sm font-semibold`}
              >
                {r}×
              </button>
            ))}
          </div>
          <button type="button" onClick={speakPace} className="btn-primary w-full py-2.5 text-sm">
            <Volume2 className="h-4 w-4" /> {t("নমুনা প্রশ্ন শুনুন", "Play sample question")}
          </button>
        </section>
      )}

      {activeTool === "voice" && (
        <section id="voice" className="saas-card mx-auto max-w-xl space-y-4 p-8">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-success-bg)] text-[var(--color-brand-primary)]">
              <Mic className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-bold">{t("ভয়েস আবেদন ড্রাফট", "Voice Request Draft")}</h2>
              <p className="text-xs text-[var(--color-text-muted)]">{t("কথা বলে খসড়া তৈরি করুন — পরে নিজে যাচাই করে জমা দিন", "Dictate a draft note using browser speech — you review before submitting")}</p>
            </div>
          </div>
          <textarea
            rows={4}
            value={voiceText}
            onChange={(e) => setVoiceText(e.target.value)}
            placeholder={t("কথা বলে বা লিখে ড্রাফট তৈরি করুন…", "Dictate or type your draft note…")}
            className="input-field text-sm"
          />
          <button type="button" onClick={startVoice} className="btn-primary w-full py-2.5 text-sm">
            <Mic className="h-4 w-4" /> {listening ? t("শুনছি…", "Listening…") : t("ভয়েস শুরু করুন", "Start dictation")}
          </button>
        </section>
      )}
    </div>
  );

  if (user) {
    return (
      <DashboardShell
        title={isBn ? meta[activeTool].bn : meta[activeTool].en}
        subtitle={isBn ? meta[activeTool].subBn : meta[activeTool].subEn}
      >
        {body}
      </DashboardShell>
    );
  }
  return body;
}

export default function FeaturesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm">Loading tool…</div>}>
      <FeaturesContent />
    </Suspense>
  );
}
