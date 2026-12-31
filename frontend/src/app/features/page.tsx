"use client";

import NextImage from "next/image";
import Link from "next/link";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import QRCode from "qrcode";
import {
  ArrowRight,
  Award,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  Mic,
  MicOff,
  Printer,
  Trash2,
  Volume2,
} from "lucide-react";
import { useApp } from "@/shared/components/AppContext";
import { useToast } from "@/components/ToastProvider";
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
  const { pushToast } = useToast();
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

  /* Combined Centre Access + Zero-PII QR Exam Pass */
  const passId = "SS-2026-PASS-01";
  const qrPayload = JSON.stringify({
    v: 1,
    passId,
    status: "PREVIEW",
    extraMinutes: 45,
    policy: "2025.1-BD",
    pii: false,
  });
  const [qr, setQr] = useState("");
  const [showPayload, setShowPayload] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const showCentreQr = activeTool === "centres" || activeTool === "qr";

  useEffect(() => {
    if (!showCentreQr) return;
    QRCode.toDataURL(qrPayload, { width: 320, margin: 1 })
      .then(setQr)
      .catch(() => setQr(""));
  }, [showCentreQr, qrPayload]);

  const copyText = async (value: string, key: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      pushToast(`${label} ${t("কপি হয়েছে", "copied")}`, "success");
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      pushToast(t("কপি করা যায়নি", "Could not copy"), "error");
    }
  };

  const downloadQr = () => {
    if (!qr) return;
    const a = document.createElement("a");
    a.href = qr;
    a.download = `${passId}.png`;
    a.click();
  };

  /* Voice intake draft — supports standard SpeechRecognition + webkitSpeechRecognition */
  const [voiceText, setVoiceText] = useState("");
  const [voiceLang, setVoiceLang] = useState<"bn-BD" | "en-US">(isBn ? "bn-BD" : "en-US");
  const [listening, setListening] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState("");
  const recRef = useRef<{ stop: () => void } | null>(null);

  useEffect(() => {
    setVoiceLang(isBn ? "bn-BD" : "en-US");
  }, [isBn]);

  useEffect(() => {
    return () => {
      try { recRef.current?.stop(); } catch { /* noop */ }
    };
  }, []);

  const toggleVoice = () => {
    if (listening && recRef.current) {
      try { recRef.current.stop(); } catch { /* noop */ }
      setListening(false);
      setVoiceStatus(t("ভয়েস বন্ধ করা হয়েছে।", "Dictation stopped."));
      return;
    }

    type SpeechRec = {
      lang: string;
      continuous: boolean;
      interimResults: boolean;
      onresult: (e: {
        resultIndex: number;
        results: ArrayLike<{ isFinal: boolean; [j: number]: { transcript: string } }>;
      }) => void;
      onerror: (e: { error?: string }) => void;
      onend: () => void;
      start: () => void;
      stop: () => void;
    };

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRec;
      webkitSpeechRecognition?: new () => SpeechRec;
    };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) {
      setVoiceStatus(
        t(
          "এই ব্রাউজারে সরাসরি ভয়েস ইনপুট সমর্থিত নয়। নিচের বাক্সে লিখুন বা দ্রুত চিপ ব্যবহার করুন।",
          "Voice recognition is not supported in this browser (try Chrome/Edge). You can type or use quick chips below."
        )
      );
      return;
    }

    try {
      const rec = new Ctor();
      rec.lang = voiceLang;
      rec.continuous = true;
      rec.interimResults = true;
      rec.onresult = (e) => {
        let finalChunk = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          if (e.results[i].isFinal) {
            finalChunk += e.results[i][0].transcript + " ";
          }
        }
        if (finalChunk.trim()) {
          setVoiceText((prev) => (prev ? `${prev.trim()} ${finalChunk.trim()}` : finalChunk.trim()));
        }
      };
      rec.onerror = (e) => {
        setListening(false);
        const reason = e.error === "not-allowed"
          ? t("মাইক্রোফোনের অনুমতি দিন (ব্রাউজার অ্যাড্রেস বারে)।", "Microphone permission denied. Allow mic access in your browser bar.")
          : e.error === "no-speech"
            ? t("কোনো কথা শোনা যায়নি — আবার চেষ্টা করুন।", "No speech detected — please try again.")
            : t(`ভয়েস ত্রুটি: ${e.error ?? "unknown"}`, `Speech error: ${e.error ?? "unknown"}`);
        setVoiceStatus(reason);
      };
      rec.onend = () => {
        setListening(false);
      };
      recRef.current = rec;
      rec.start();
      setListening(true);
      setVoiceStatus(
        voiceLang === "bn-BD"
          ? "শুনছি (বাংলা)... থামাতে আবার ক্লিক করুন।"
          : "Listening (English)... click again to stop."
      );
    } catch {
      setListening(false);
      setVoiceStatus(
        t("মাইক্রোফোন চালু করা যায়নি। নিচে লিখে ড্রাফট তৈরি করুন।", "Could not start microphone. Type your draft below.")
      );
    }
  };

  const quickChips = isBn
    ? ["SSC পরীক্ষা", "সাধারণ গণিত", "১৮০ মিনিট", "বড় হরফের প্রশ্ন", "নিরিবিলি কক্ষ", "র‍্যাম্প সুবিধা"]
    : ["SSC Exam", "General Math", "180 min", "Large print", "Quiet room", "Wheelchair ramp"];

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
      bn: "কেন্দ্র ও QR পাস",
      en: "Centre Access & QR Pass",
      subBn: "জিরো-PII অনুমোদন QR পাস এবং পরীক্ষা কেন্দ্রের সুবিধা একসাথে",
      subEn: "Zero-PII exam pass QR together with accessible centre directory",
    },
    certificate: {
      bn: "ECA সনদ",
      en: "Volunteer ECA Certificate",
      subBn: "প্রিন্ট-রেডি স্বেচ্ছাসেবক সেবার সনদ প্রিভিউ",
      subEn: "Print-ready volunteer service certificate preview",
    },
    qr: {
      bn: "কেন্দ্র ও QR পাস",
      en: "Centre Access & QR Pass",
      subBn: "জিরো-PII অনুমোদন QR পাস এবং পরীক্ষা কেন্দ্রের সুবিধা একসাথে",
      subEn: "Zero-PII exam pass QR together with accessible centre directory",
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
    ["centres", t("কেন্দ্র ও QR পাস", "Centre & QR Pass")],
    ["certificate", t("ECA সনদ", "Certificate")],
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
      {showCentreQr && (
        <div className="space-y-6">
          {/* MealMate-inspired clean horizontal QR Exam Pass Card */}
          <section id="qr" className="saas-card grid gap-6 p-6 md:grid-cols-[220px_minmax(0,1fr)] md:items-center">
            <div className="flex flex-col items-center">
              <div className="rounded-2xl border border-[var(--color-border)] bg-white p-3.5 shadow-sm">
                {qr ? (
                  <NextImage unoptimized width={176} height={176} src={qr} alt="Zero-PII exam pass QR preview" />
                ) : (
                  <div className="h-[176px] w-[176px] animate-pulse rounded-xl bg-slate-100" />
                )}
              </div>
              <span className="mt-2.5 text-xs font-medium text-[var(--color-text-muted)]">
                {t("কেন্দ্রে যাচাইয়ের জন্য স্ক্যান করুন", "Scan at centre.")}
              </span>
            </div>

            <div className="min-w-0 space-y-0 divide-y divide-[var(--color-border)]">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4">
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-[var(--color-text-muted)]">
                    {t("এক্সাম পাস আইডি (নমুনা)", "Exam Pass ID (Preview)")}
                  </div>
                  <div className="mt-0.5 truncate font-mono text-xl font-extrabold tracking-tight sm:text-2xl">
                    {passId}
                  </div>
                </div>
                <span className="status-badge status-warning text-[10px]">
                  {t("অনুমোদনে সাইনড QR ইস্যু", "Signed on Approval")}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-xs">
                <span className="font-medium text-[var(--color-text-muted)]">
                  {t("নীতিমালা ও অতিরিক্ত সময়", "Policy & Extra Time")}
                </span>
                <span className="rounded-full bg-[var(--color-success-bg)] px-3 py-1 font-bold text-[var(--color-brand-primary)]">
                  2025.1-BD · +45m
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-xs">
                <span className="font-medium text-[var(--color-text-muted)]">
                  {t("জিরো-PII পেলোড", "Zero-PII Payload")}
                </span>
                <div className="flex items-center gap-2">
                  <code className="max-w-[210px] truncate rounded-lg bg-[var(--color-bg-elevated)] px-2.5 py-1 text-[11px]">
                    {showPayload ? qrPayload : "••••••••••••••••••••"}
                  </code>
                  <button
                    type="button"
                    onClick={() => setShowPayload((s) => !s)}
                    aria-label={showPayload ? "Hide payload" : "Show payload"}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--color-border-strong)] hover:border-[var(--color-brand-primary)]"
                  >
                    {showPayload ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => void copyText(qrPayload, "payload", t("QR ডেটা", "QR payload"))}
                    aria-label="Copy payload"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--color-border-strong)] hover:border-[var(--color-brand-primary)]"
                  >
                    {copiedKey === "payload" ? <Check className="h-3.5 w-3.5 text-[var(--color-success)]" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
                <span className="text-[11px] text-[var(--color-text-muted)]">
                  {t("নাম, ফোন বা মেডিকেল তথ্য থাকে না", "No name, phone or medical data included")}
                </span>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={downloadQr} className="btn-secondary px-3.5 py-2 text-xs">
                    <Download className="h-3.5 w-3.5" /> {t("QR (PNG)", "QR (PNG)")}
                  </button>
                  <button
                    type="button"
                    onClick={() => void copyText(passId, "passId", t("পাস আইডি", "Pass ID"))}
                    className="btn-secondary px-3.5 py-2 text-xs"
                  >
                    {copiedKey === "passId" ? <Check className="h-3.5 w-3.5 text-[var(--color-success)]" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{t("পাস আইডি", "Pass ID")}</span>
                  </button>
                </div>
              </div>
            </div>
          </section>

          <LiveCentreDirectory />
        </div>
      )}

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
        <section id="voice" className="grid gap-6 lg:grid-cols-12">
          {/* LEFT: Mic Control Studio */}
          <div className="saas-card flex flex-col items-center justify-center gap-4 p-7 text-center lg:col-span-5">
            <button
              type="button"
              onClick={toggleVoice}
              aria-pressed={listening}
              aria-label={listening ? t("ভয়েস বন্ধ করুন", "Stop dictation") : t("ভয়েস শুরু করুন", "Start dictation")}
              className={`inline-flex h-20 w-20 items-center justify-center rounded-full border-4 transition ${
                listening
                  ? "animate-pulse border-rose-400/50 bg-rose-600 text-white shadow-lg"
                  : "border-[var(--color-brand-primary)]/30 bg-[var(--color-brand-primary)] text-white hover:scale-105"
              }`}
            >
              {listening ? <MicOff className="h-8 w-8" /> : <Mic className="h-8 w-8" />}
            </button>
            <div>
              <h2 className="text-lg font-bold">
                {listening ? t("এখন শুনছি…", "Listening now…") : t("ভয়েস আবেদন ড্রাফট", "Voice Request Draft")}
              </h2>
              <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                {voiceStatus || t("কথা বলে খসড়া তৈরি করুন — পরে নিজে যাচাই করে জমা দিন।", "Click the mic and speak clearly — you review before submitting.")}
              </p>
            </div>

            <div className="flex items-center gap-1.5 rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] p-1">
              <button
                type="button"
                onClick={() => setVoiceLang("bn-BD")}
                className={`rounded-full px-3.5 py-1 text-xs font-bold transition ${
                  voiceLang === "bn-BD" ? "bg-[var(--color-brand-primary)] text-white" : "text-[var(--color-text-secondary)]"
                }`}
              >
                বাংলা
              </button>
              <button
                type="button"
                onClick={() => setVoiceLang("en-US")}
                className={`rounded-full px-3.5 py-1 text-xs font-bold transition ${
                  voiceLang === "en-US" ? "bg-[var(--color-brand-primary)] text-white" : "text-[var(--color-text-secondary)]"
                }`}
              >
                English
              </button>
            </div>
          </div>

          {/* RIGHT: Editable Draft + Quick Chips + Actions */}
          <div className="saas-card flex flex-col gap-4 p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold">{t("আপনার খসড়া নোট", "Your Draft Note")}</h3>
                <p className="text-[11px] text-[var(--color-text-muted)]">
                  {t("দ্রুত যোগ করতে নিচের চিপগুলোতে ক্লিক করুন", "Tap quick chips to insert common details")}
                </p>
              </div>
              <span className="font-mono text-[11px] text-[var(--color-text-muted)]">
                {voiceText.trim() ? voiceText.trim().split(/\s+/).length : 0} {t("শব্দ", "words")}
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {quickChips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setVoiceText((prev) => (prev ? `${prev.trim()}, ${chip}` : chip))}
                  className="rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] px-3 py-1 text-xs font-medium transition hover:border-[var(--color-brand-primary)] hover:text-[var(--color-brand-primary)]"
                >
                  + {chip}
                </button>
              ))}
            </div>

            <textarea
              rows={5}
              value={voiceText}
              onChange={(e) => setVoiceText(e.target.value)}
              placeholder={t(
                "উদাহরণ: SSC সাধারণ গণিত, ১৮০ মিনিট, বড় হরফের প্রশ্নপত্র ও নিরিবিলি কক্ষ প্রয়োজন…",
                "Example: SSC General Math, 180 min, need large-print sheet and quiet room…"
              )}
              className="input-field text-sm leading-relaxed"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={!voiceText.trim()}
                  onClick={() => void copyText(voiceText, "draft", t("ড্রাফট", "Draft"))}
                  className="btn-secondary px-3.5 py-2 text-xs disabled:opacity-50"
                >
                  {copiedKey === "draft" ? <Check className="h-3.5 w-3.5 text-[var(--color-success)]" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{t("কপি", "Copy")}</span>
                </button>
                <button
                  type="button"
                  disabled={!voiceText}
                  onClick={() => { setVoiceText(""); setVoiceStatus(""); }}
                  className="btn-secondary px-3.5 py-2 text-xs disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" /> {t("মুছুন", "Clear")}
                </button>
              </div>
              <Link href="/examinee?tab=overview" className="btn-primary px-4 py-2 text-xs">
                <span>{t("আবেদন ফর্মে যান", "Open Exam Request")}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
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
