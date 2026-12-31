"use client";

import NextImage from "next/image";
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
  Sparkles,
  Square,
  Trash2,
  Volume2,
} from "lucide-react";
import { useApp } from "@/shared/components/AppContext";
import { useToast } from "@/components/ToastProvider";
import { DashboardShell } from "@/components/DashboardShell";
import { BrandLogo } from "@/components/BrandLogo";
import { apiRequest } from "@/shared/lib/api";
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

  /* Combined Centre Access + Zero-PII QR Exam Pass (live DB request when signed in) */
  type MiniExamReq = {
    id: string;
    examLevel: string;
    status: string;
    extraTimeMinutes: number;
    policyVersion: string;
    centreName: string;
  };
  const [myReqs, setMyReqs] = useState<MiniExamReq[]>([]);
  const [selectedReqId, setSelectedReqId] = useState<string>("");
  const [verifyInput, setVerifyInput] = useState("");
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [verifyResult, setVerifyResult] = useState<{ ok: boolean; msg: string; data?: Record<string, string | number | boolean> } | null>(null);
  const showCentreQr = activeTool === "centres" || activeTool === "qr";

  useEffect(() => {
    if (!showCentreQr || !user || user.role === "SCRIBE") {
      setMyReqs([]);
      return;
    }
    apiRequest<MiniExamReq[]>("/api/v1/examination-requests")
      .then((list) => {
        const rows = Array.isArray(list) ? list : [];
        setMyReqs(rows);
        if (rows.length > 0 && !selectedReqId) setSelectedReqId(rows[0].id);
      })
      .catch(() => setMyReqs([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showCentreQr, user?.id, user?.role]);

  const activeReq = myReqs.find((r) => r.id === selectedReqId) ?? myReqs[0] ?? null;
  const passId = activeReq ? `SS-${activeReq.id.slice(0, 8).toUpperCase()}` : "SS-2026-PREVIEW";
  const passStatus = activeReq ? activeReq.status : "PREVIEW";
  const passExtra = activeReq ? activeReq.extraTimeMinutes : 45;
  const passPolicy = activeReq ? activeReq.policyVersion : "2025.1-BD";
  const passCentre = activeReq ? activeReq.centreName : t("নমুনা পরীক্ষা কেন্দ্র", "Sample Exam Centre");
  const qrPayload = JSON.stringify({
    v: 1,
    passId,
    level: activeReq ? activeReq.examLevel : "SSC",
    status: passStatus,
    extraMinutes: passExtra,
    policy: passPolicy,
    centre: passCentre,
    pii: false,
  });
  const [qr, setQr] = useState("");
  const [showPayload, setShowPayload] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!showCentreQr) return;
    QRCode.toDataURL(qrPayload, { width: 320, margin: 1 })
      .then(setQr)
      .catch(() => setQr(""));
  }, [showCentreQr, qrPayload]);

  const verifyQrPayload = () => {
    const raw = verifyInput.trim();
    if (!raw) {
      setVerifyResult({ ok: false, msg: t("QR পেলোড পেস্ট করুন।", "Paste a QR payload to decode.") });
      return;
    }
    try {
      const obj = JSON.parse(raw) as Record<string, unknown>;
      if (!obj.passId || !obj.policy || obj.pii !== false) {
        setVerifyResult({ ok: false, msg: t("অবৈধ বা PII-যুক্ত পেলোড।", "Invalid or non-Zero-PII pass payload.") });
        return;
      }
      setVerifyResult({
        ok: true,
        msg: t("বৈধ জিরো-PII পাস স্ট্রাকচার।", "Valid Zero-PII exam pass structure."),
        data: {
          passId: String(obj.passId),
          level: String(obj.level ?? "—"),
          status: String(obj.status ?? "—"),
          extraMinutes: Number(obj.extraMinutes ?? 0),
          policy: String(obj.policy),
          centre: String(obj.centre ?? "—"),
        },
      });
    } catch {
      setVerifyResult({ ok: false, msg: t("JSON ফরম্যাট সঠিক নয়।", "Could not parse QR JSON payload.") });
    }
  };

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

  /* Voice intake draft — supports standard SpeechRecognition + webkitSpeechRecognition + live interim preview */
  const [voiceText, setVoiceText] = useState("");
  const [interimText, setInterimText] = useState("");
  const [voiceLang, setVoiceLang] = useState<"bn-BD" | "en-US">(isBn ? "bn-BD" : "en-US");
  const [listening, setListening] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState("");
  const [parsingVoice, setParsingVoice] = useState(false);
  const [parsedDraft, setParsedDraft] = useState<{
    provider: string;
    examLevel: string | null;
    subject: string | null;
    durationMinutes: number | null;
    preferredLanguage: string | null;
    accommodations: string[];
    normalizedSummary: string | null;
    disclaimer: string;
  } | null>(null);
  const recRef = useRef<{ stop: () => void } | null>(null);

  const parseVoiceDraft = async (textOverride?: string) => {
    const raw = (textOverride ?? voiceText).trim();
    if (raw.length < 2) return;
    setParsingVoice(true);
    try {
      const res = await apiRequest<NonNullable<typeof parsedDraft>>("/api/v1/public/voice-parse", {
        method: "POST",
        body: JSON.stringify({ transcript: raw, lang: voiceLang }),
      });
      setParsedDraft(res);
    } catch {
      pushToast(t("ড্রাফট বিশ্লেষণ করা যায়নি।", "Could not analyze draft."), "error");
    } finally {
      setParsingVoice(false);
    }
  };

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
        let liveChunk = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const piece = e.results[i][0].transcript;
          if (e.results[i].isFinal) {
            finalChunk += piece + " ";
          } else {
            liveChunk += piece + " ";
          }
        }
        setInterimText(liveChunk.trim());
        if (finalChunk.trim()) {
          setVoiceText((prev) => (prev ? `${prev.trim()} ${finalChunk.trim()}` : finalChunk.trim()));
          setInterimText("");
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
        setInterimText("");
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

  /* Certificate Studio state (preview only; never claims official board certification) */
  const defaultRecipient =
    user?.role === "SCRIBE"
      ? user.fullName.replace(/\s*\([^)]*\)/g, "").replace(/\s*—.*/, "").trim()
      : t("স্বেচ্ছাসেবক শ্রুতিলিপিকার", "Volunteer Scribe Recipient");
  const [certName, setCertName] = useState(defaultRecipient);
  const [certPeriod, setCertPeriod] = useState("SSC / HSC Support · 2026");
  const [certSessions, setCertSessions] = useState("3 Exams · 12 Hours");

  /* Dictation pacing trainer — full bilingual studio with Play/Stop & WPM estimate */
  const [rate, setRate] = useState(1);
  const [paceLang, setPaceLang] = useState<"bn-BD" | "en-US">(isBn ? "bn-BD" : "en-US");
  const [paceKey, setPaceKey] = useState<"math" | "bangla" | "physics">("math");
  const [paceSpeaking, setPaceSpeaking] = useState(false);
  const [paceMsg, setPaceMsg] = useState("");

  const PACE_PROMPTS: Record<"math" | "bangla" | "physics", { labelBn: string; labelEn: string; bn: string; en: string }> = {
    math: {
      labelBn: "গণিত",
      labelEn: "Math",
      bn: "প্রশ্ন ১: একটি সমকোণী ত্রিভুজের অতিভুজ ৫ সেমি এবং ভূমি ৩ সেমি হলে লম্বের দৈর্ঘ্য নির্ণয় করো।",
      en: "Question 1: If a right triangle has hypotenuse 5 cm and base 3 cm, calculate the perpendicular height.",
    },
    bangla: {
      labelBn: "সাহিত্য",
      labelEn: "Literature",
      bn: "প্রশ্ন ২: প্রবন্ধটির মূল বক্তব্য তিনটি পরিষ্কার বাক্যে নিজের ভাষায় ব্যাখ্যা করো।",
      en: "Question 2: Summarize the central argument of the passage in three clear sentences using your own words.",
    },
    physics: {
      labelBn: "পদার্থবিজ্ঞান",
      labelEn: "Physics",
      bn: "প্রশ্ন ৩: একটি বস্তুর ভর ২ কেজি এবং ত্বরণ ৪ মিটার/সেকেন্ড² হলে প্রযুক্ত বলের মান নির্ণয় করো।",
      en: "Question 3: Given a mass of 2 kg and acceleration of 4 m/s², calculate the net force applied.",
    },
  };

  const [paceText, setPaceText] = useState(PACE_PROMPTS.math[isBn ? "bn" : "en"]);

  useEffect(() => {
    setPaceLang(isBn ? "bn-BD" : "en-US");
    setPaceText(PACE_PROMPTS[paceKey][isBn ? "bn" : "en"]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isBn]);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        try { window.speechSynthesis.cancel(); } catch { /* noop */ }
      }
    };
  }, []);

  const speakTextSmart = (text: string, targetLang: "bn-BD" | "en-US", speed: number, onStatus: (s: string) => void, onDone: () => void) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      onStatus(t("এই ব্রাউজারে ভয়েস প্লেব্যাক সমর্থিত নয়।", "Speech playback is not supported in this browser."));
      onDone();
      return;
    }
    const speech = window.speechSynthesis;
    try { speech.cancel(); } catch { /* noop */ }
    const cleaned = text.trim();
    if (!cleaned) { onDone(); return; }
    const u = new SpeechSynthesisUtterance(cleaned);
    u.lang = targetLang;
    u.rate = speed;
    const voices = speech.getVoices();
    const prefix = targetLang.startsWith("bn") ? "bn" : "en";
    const matched = voices.find((v) => v.lang.toLowerCase() === targetLang.toLowerCase())
      || voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
    if (matched) {
      u.voice = matched;
      onStatus("");
    } else if (prefix === "bn") {
      onStatus(t("ডিভাইসে বাংলা ভয়েস প্যাক না থাকলে ডিফল্ট ভয়েসে পড়বে।", "No Bangla voice installed on device — using browser default."));
    }
    u.onerror = (ev) => {
      const err = ev?.error ?? "";
      if (err === "canceled" || err === "interrupted") return;
      onStatus(t("ভয়েস চালু করা যায়নি — ডিভাইস ভয়েস সেটিংস দেখুন।", "Could not play audio — check device voice settings."));
      onDone();
    };
    u.onend = onDone;
    speech.speak(u);
  };

  const togglePaceSpeech = () => {
    if (paceSpeaking && typeof window !== "undefined" && "speechSynthesis" in window) {
      try { window.speechSynthesis.cancel(); } catch { /* noop */ }
      setPaceSpeaking(false);
      return;
    }
    setPaceSpeaking(true);
    speakTextSmart(paceText, paceLang, rate, setPaceMsg, () => setPaceSpeaking(false));
  };

  const readBackDraft = () => {
    if (!voiceText.trim()) return;
    speakTextSmart(voiceText, voiceLang, 0.95, setVoiceStatus, () => {});
  };

  const paceWords = paceText.trim() ? paceText.trim().split(/\s+/).length : 0;
  const estWpm = Math.round(130 * rate);
  const estSeconds = paceWords ? Math.max(2, Math.round((paceWords / estWpm) * 60)) : 0;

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
                    {activeReq ? t("লাইভ এক্সাম পাস আইডি", "Live Exam Pass ID") : t("এক্সাম পাস আইডি (নমুনা)", "Exam Pass ID (Preview)")}
                  </div>
                  <div className="mt-0.5 truncate font-mono text-xl font-extrabold tracking-tight sm:text-2xl">
                    {passId}
                  </div>
                  {myReqs.length > 1 && (
                    <select
                      value={selectedReqId}
                      onChange={(e) => setSelectedReqId(e.target.value)}
                      className="input-field mt-2 min-h-8 max-w-xs py-1 text-xs"
                      aria-label={t("পরীক্ষা নির্বাচন", "Select exam request")}
                    >
                      {myReqs.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.examLevel} · {r.centreName} ({r.status})
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <span className={`status-badge text-[10px] ${passStatus === "APPROVED" ? "status-success" : "status-warning"}`}>
                  {passStatus}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-xs">
                <span className="font-medium text-[var(--color-text-muted)]">
                  {t("কেন্দ্র ও নীতিমালা", "Centre & Policy")}
                </span>
                <span className="rounded-full bg-[var(--color-success-bg)] px-3 py-1 font-bold text-[var(--color-brand-primary)]">
                  {passPolicy} · +{passExtra}m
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
                  <button type="button" onClick={() => setVerifyOpen((v) => !v)} className="btn-secondary px-3.5 py-2 text-xs">
                    {verifyOpen ? t("যাচাই বন্ধ", "Hide Verifier") : t("QR যাচাই করুন", "Verify QR")}
                  </button>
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

              {verifyOpen && (
                <div className="space-y-2.5 pt-4">
                  <div className="flex flex-wrap gap-2">
                    <input
                      value={verifyInput}
                      onChange={(e) => setVerifyInput(e.target.value)}
                      placeholder={t("স্ক্যান করা QR JSON পেলোড এখানে পেস্ট করুন...", "Paste scanned QR JSON payload to decode & verify...")}
                      className="input-field min-h-9 flex-1 font-mono text-xs"
                    />
                    <button type="button" onClick={verifyQrPayload} className="btn-primary px-4 py-1.5 text-xs">
                      {t("ডিকোড করুন", "Decode")}
                    </button>
                  </div>
                  {verifyResult && (
                    <div className={`rounded-xl border p-3 text-xs ${
                      verifyResult.ok
                        ? "border-[var(--color-success-border)] bg-[var(--color-success-bg)]"
                        : "border-[var(--color-danger-border)] bg-[var(--color-danger-bg)]"
                    }`}>
                      <div className="font-bold">{verifyResult.msg}</div>
                      {verifyResult.data && (
                        <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px]">
                          <span>ID: {String(verifyResult.data.passId)}</span>
                          <span>Level: {String(verifyResult.data.level)}</span>
                          <span>Status: {String(verifyResult.data.status)}</span>
                          <span>Extra: +{String(verifyResult.data.extraMinutes)}m</span>
                          <span>Policy: {String(verifyResult.data.policy)}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>

          <LiveCentreDirectory />
        </div>
      )}

      {activeTool === "certificate" && (
        <section id="certificate" className="grid gap-6 lg:grid-cols-12 lg:items-start">
          {/* LEFT: Controls (hidden on print) */}
          <div className="no-print saas-card space-y-4 p-6 lg:col-span-4">
            <div>
              <h2 className="text-base font-bold">{t("সনদ কাস্টমাইজ করুন", "Customize Certificate")}</h2>
              <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                {t("শুধু ডান পাশের সনদটি প্রিন্ট বা PDF হবে।", "Only the certificate card on the right prints to PDF.")}
              </p>
            </div>
            <label className="block text-xs font-semibold">
              {t("প্রাপকের নাম", "Recipient name")}
              <input value={certName} onChange={(e) => setCertName(e.target.value)} className="input-field mt-1.5 text-sm" />
            </label>
            <label className="block text-xs font-semibold">
              {t("সেবার সময়কাল", "Service period")}
              <input value={certPeriod} onChange={(e) => setCertPeriod(e.target.value)} className="input-field mt-1.5 text-sm" />
            </label>
            <label className="block text-xs font-semibold">
              {t("মোট অবদান", "Sessions / hours")}
              <input value={certSessions} onChange={(e) => setCertSessions(e.target.value)} className="input-field mt-1.5 text-sm" />
            </label>
            <button type="button" onClick={() => window.print()} className="btn-primary w-full py-2.5 text-xs">
              <Printer className="h-4 w-4" /> {t("সনদ প্রিন্ট / PDF", "Print / Save Certificate PDF")}
            </button>
          </div>

          {/* RIGHT: Formal Printable Certificate */}
          <div className="print-sheet overflow-hidden rounded-3xl border-2 border-[#f5b82e]/80 bg-[var(--color-surface)] p-8 text-center shadow-lg sm:p-12 lg:col-span-8">
            <div className="mx-auto flex max-w-xl flex-col items-center">
              <BrandLogo size={54} />
              <div className="mt-4 text-[11px] font-bold uppercase tracking-[0.26em] text-[var(--color-brand-primary)]">
                ShrutiSathi · Certificate of Service
              </div>
              <div className="my-4 h-px w-24 bg-[#f5b82e]" aria-hidden="true" />
              <p className="text-xs uppercase tracking-widest text-[var(--color-text-muted)]">
                {t("প্রদান করা হলো", "Presented To")}
              </p>
              <h2 className="mt-2 break-words text-2xl font-extrabold tracking-tight sm:text-4xl">
                {certName.trim() || t("স্বেচ্ছাসেবক শ্রুতিলিপিকার", "Volunteer Scribe Recipient")}
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                {t(
                  "দৃষ্টিপ্রতিবন্ধী ও লেখা-সহায়তা প্রয়োজন এমন পরীক্ষার্থীদের জন্য ২০২৫ নীতিমালা-সম্মত শ্রুতিলিখন সহায়তা প্রদানের স্বীকৃতিস্বরূপ এই সনদ প্রদান করা হলো।",
                  "In recognition of verified, policy-compliant scribe support provided to ensure equal examination access in Bangladesh."
                )}
              </p>
              <div className="mt-8 grid w-full grid-cols-3 gap-4 border-t border-[var(--color-border)] pt-5 text-xs">
                <div>
                  <div className="text-[10px] font-semibold uppercase text-[var(--color-text-muted)]">{t("সময়কাল", "Period")}</div>
                  <div className="mt-0.5 font-bold">{certPeriod || "2026"}</div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase text-[var(--color-text-muted)]">{t("অবদান", "Service")}</div>
                  <div className="mt-0.5 font-bold text-[var(--color-brand-primary)]">{certSessions || "Verified"}</div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase text-[var(--color-text-muted)]">{t("ধরন", "Status")}</div>
                  <div className="mt-0.5 font-bold text-[var(--color-warning)]">Preview Draft</div>
                </div>
              </div>
              <div className="mt-8 flex w-full items-end justify-between border-t border-dashed border-[var(--color-border)] pt-5 text-[11px] text-[var(--color-text-muted)]">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <Award className="h-3.5 w-3.5 text-[#f5b82e]" aria-hidden="true" />
                  <span>UN SDG 10 · Target 10.2</span>
                </span>
                <span className="font-mono">Policy 2025.1-BD</span>
              </div>
            </div>
          </div>
        </section>
      )}

      {activeTool === "pacing" && (
        <section id="pacing" className="grid gap-6 lg:grid-cols-12">
          {/* LEFT: Speed & Voice Controls */}
          <div className="saas-card space-y-5 p-6 lg:col-span-5">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-success-bg)] text-[var(--color-brand-primary)]">
                <Volume2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-bold">{t("ডিকটেশন গতি স্টুডিও", "Dictation Pace Studio")}</h2>
                <p className="text-xs text-[var(--color-text-muted)]">{t("বাংলা ও ইংরেজি গতির অনুশীলন", "Align reading speed before exam day")}</p>
              </div>
            </div>

            <div>
              <div className="mb-2 text-xs font-semibold text-[var(--color-text-secondary)]">{t("ভয়েস ভাষা", "Voice language")}</div>
              <div className="flex gap-1.5 rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] p-1">
                {(["bn-BD", "en-US"] as const).map((vl) => (
                  <button
                    key={vl}
                    type="button"
                    onClick={() => {
                      setPaceLang(vl);
                      setPaceText(PACE_PROMPTS[paceKey][vl === "bn-BD" ? "bn" : "en"]);
                    }}
                    className={`flex-1 rounded-full py-1.5 text-xs font-bold transition ${
                      paceLang === vl ? "bg-[var(--color-brand-primary)] text-white" : "text-[var(--color-text-secondary)]"
                    }`}
                  >
                    {vl === "bn-BD" ? "বাংলা" : "English"}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[var(--color-text-secondary)]">
                <span>{t("পড়ার গতি", "Playback speed")}</span>
                <span className="font-mono text-[var(--color-brand-primary)]">~{estWpm} WPM</span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {[0.6, 0.8, 1, 1.25, 1.5].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRate(r)}
                    className={`${rate === r ? "btn-primary" : "btn-secondary"} px-1 py-2 text-xs font-bold`}
                  >
                    {r}×
                  </button>
                ))}
              </div>
            </div>

            <button type="button" onClick={togglePaceSpeech} className="btn-primary w-full py-2.5 text-sm">
              {paceSpeaking ? <Square className="h-4 w-4 fill-current" /> : <Volume2 className="h-4 w-4" />}
              <span>{paceSpeaking ? t("থামান", "Stop Audio") : t("নমুনা প্রশ্ন শুনুন", "Play Sample Prompt")}</span>
            </button>
            {paceMsg && <p role="status" className="text-[11px] text-[var(--color-text-muted)]">{paceMsg}</p>}
          </div>

          {/* RIGHT: Prompt Selector + Editable Script + Metrics */}
          <div className="saas-card flex flex-col gap-4 p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(["math", "bangla", "physics"] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => {
                      setPaceKey(k);
                      setPaceText(PACE_PROMPTS[k][paceLang === "bn-BD" ? "bn" : "en"]);
                    }}
                    className={`${paceKey === k ? "btn-primary" : "btn-secondary"} rounded-full px-3.5 py-1.5 text-xs`}
                  >
                    {paceLang === "bn-BD" ? PACE_PROMPTS[k].labelBn : PACE_PROMPTS[k].labelEn}
                  </button>
                ))}
              </div>
              <span className="font-mono text-[11px] text-[var(--color-text-muted)]">
                {paceWords} {t("শব্দ", "words")} · ~{estSeconds}s
              </span>
            </div>

            <textarea
              rows={5}
              value={paceText}
              onChange={(e) => setPaceText(e.target.value)}
              className="input-field text-sm leading-relaxed"
              aria-label={t("অনুশীলন পাঠ্য", "Practice dictation prompt")}
            />

            <p className="text-xs text-[var(--color-text-muted)]">
              {t(
                "টিপ: পরীক্ষার আগে ০.৮× থেকে ১× গতিতে শুনে শ্রুতিলিপিকারের লেখার স্বাচ্ছন্দ্য মিলিয়ে নিন।",
                "Tip: Practice at 0.8×–1× before exam day so examinee and scribe align comfortably."
              )}
            </p>
          </div>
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

            {interimText && (
              <div className="rounded-xl border border-dashed border-[var(--color-brand-primary)]/50 bg-[var(--color-success-bg)] px-3.5 py-2 text-xs text-[var(--color-text-secondary)]">
                {interimText}…
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={parsingVoice || voiceText.trim().length < 2}
                  onClick={() => void parseVoiceDraft()}
                  className="btn-secondary px-3.5 py-2 text-xs disabled:opacity-50"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[var(--color-brand-primary)]" />
                  <span>{parsingVoice ? t("বিশ্লেষণ হচ্ছে…", "Analyzing…") : t("স্মার্ট বিশ্লেষণ", "Smart Parse")}</span>
                </button>
                <button
                  type="button"
                  disabled={!voiceText.trim()}
                  onClick={readBackDraft}
                  className="btn-secondary px-3.5 py-2 text-xs disabled:opacity-50"
                >
                  <Volume2 className="h-3.5 w-3.5" /> {t("পড়ে শোনান", "Read back")}
                </button>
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
                  onClick={() => { setVoiceText(""); setInterimText(""); setVoiceStatus(""); setParsedDraft(null); }}
                  className="btn-secondary px-3.5 py-2 text-xs disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" /> {t("মুছুন", "Clear")}
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  try {
                    if (voiceText.trim()) {
                      sessionStorage.setItem("ss-voice-draft", voiceText.trim());
                    }
                    if (parsedDraft) {
                      sessionStorage.setItem("ss-voice-parsed", JSON.stringify(parsedDraft));
                    }
                  } catch { /* ignore storage errors */ }
                  if (!user) {
                    pushToast(
                      t("আবেদন করতে আগে লগইন করুন — আপনার ড্রাফট সংরক্ষিত থাকবে।", "Sign in to continue — your draft is saved for this session."),
                      "info"
                    );
                    router.push("/login");
                  } else if (user.role === "EXAMINEE") {
                    router.push("/examinee?tab=overview");
                  } else if (user.role === "SCRIBE") {
                    router.push("/scribe?tab=overview");
                  } else {
                    router.push("/authority?view=requests");
                  }
                }}
                className="btn-primary px-4 py-2 text-xs"
              >
                <span>
                  {!user
                    ? t("লগইন করে আবেদন করুন", "Sign in to Request")
                    : user.role === "EXAMINEE"
                      ? t("আবেদন ফর্মে যান", "Open Exam Request")
                      : user.role === "SCRIBE"
                        ? t("ড্যাশবোর্ডে যান", "Open Scribe Portal")
                        : t("সব আবেদন দেখুন", "View Requests")}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {parsedDraft && (
              <div className="space-y-3 rounded-2xl border border-[var(--color-brand-primary)]/35 bg-[var(--color-success-bg)]/60 p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[var(--color-text-primary)]">
                    {t("শনাক্তকৃত আবেদনের তথ্য", "Extracted Request Fields")}
                  </span>
                  <span className={`status-badge text-[10px] ${parsedDraft.provider === "GEMINI" ? "status-success" : "status-warning"}`}>
                    {parsedDraft.provider === "GEMINI" ? "Gemini AI" : "Local Parser"}
                  </span>
                </div>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-xl bg-[var(--color-surface)] p-2.5 border border-[var(--color-border)]">
                    <div className="text-[10px] text-[var(--color-text-muted)]">{t("পরীক্ষার স্তর", "Level")}</div>
                    <div className="font-bold">{parsedDraft.examLevel ?? "—"}</div>
                  </div>
                  <div className="rounded-xl bg-[var(--color-surface)] p-2.5 border border-[var(--color-border)]">
                    <div className="text-[10px] text-[var(--color-text-muted)]">{t("বিষয়", "Subject")}</div>
                    <div className="font-bold">{parsedDraft.subject ?? "—"}</div>
                  </div>
                  <div className="rounded-xl bg-[var(--color-surface)] p-2.5 border border-[var(--color-border)]">
                    <div className="text-[10px] text-[var(--color-text-muted)]">{t("সময়কাল", "Duration")}</div>
                    <div className="font-bold">{parsedDraft.durationMinutes ? `${parsedDraft.durationMinutes} min` : "—"}</div>
                  </div>
                  <div className="rounded-xl bg-[var(--color-surface)] p-2.5 border border-[var(--color-border)]">
                    <div className="text-[10px] text-[var(--color-text-muted)]">{t("ভাষা", "Language")}</div>
                    <div className="font-bold">{parsedDraft.preferredLanguage ?? "—"}</div>
                  </div>
                </div>
                {parsedDraft.accommodations.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {parsedDraft.accommodations.map((a) => (
                      <span key={a} className="rounded-full bg-[var(--color-surface)] px-2.5 py-0.5 text-[11px] font-medium border border-[var(--color-border)]">
                        ✓ {a}
                      </span>
                    ))}
                  </div>
                )}
                <p className="text-[10.5px] text-[var(--color-text-muted)]">{parsedDraft.disclaimer}</p>
              </div>
            )}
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
