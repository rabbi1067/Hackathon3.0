"use client";
import NextImage from "next/image";

import { useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import {
  Award, BarChart3, CheckCircle2, ClipboardList, Gauge, Mic, QrCode,
  ShieldAlert, Sparkles, Volume2, Wand2,
} from "lucide-react";
import Link from "next/link";
import { useApp } from "@/shared/components/AppContext";
import { DashboardShell } from "@/components/DashboardShell";
import { useFocusTrap } from "@/shared/lib/useFocusTrap";

/**
 * Feature showcase surfaces. Anything computed in the browser from the
 * synthetic demo pool is labelled [Demo]; production decisions always come
 * from the backend policy/matching engines and a human authority.
 */

const DEMO_POOL = [
  { alias: "Scribe A", grade: 8, area: "Mirpur", km: 1, subjects: ["Math", "Physics"], symbols: true, wpm: 32, langs: ["Bangla", "English"], verified: true },
  { alias: "Scribe B", grade: 8, area: "Mirpur", km: 2, subjects: ["Bangla", "English"], symbols: false, wpm: 26, langs: ["Bangla"], verified: true },
  { alias: "Scribe C", grade: 7, area: "Uttara", km: 6, subjects: ["Math", "Arabic"], symbols: true, wpm: 29, langs: ["Bangla", "Arabic"], verified: true },
  { alias: "Scribe D", grade: 8, area: "Dhanmondi", km: 5, subjects: ["Math", "Physics", "Chemistry"], symbols: true, wpm: 35, langs: ["Bangla", "English"], verified: true },
  { alias: "Scribe E", grade: 9, area: "Mirpur", km: 1, subjects: ["Math"], symbols: true, wpm: 38, langs: ["Bangla"], verified: true },
];

function Section({ id, icon: Icon, title, children }: { id: string; icon: typeof Gauge; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="saas-card scroll-mt-24 p-6 sm:p-8">
      <h2 className="flex items-center gap-2.5 text-xl font-bold sm:text-2xl">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-success-bg)] text-[var(--color-brand-primary)]">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        {title}
      </h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export default function FeaturesPage() {
  const { lang, user } = useApp();
  const t = (bn: string, en: string) => (lang === "bn" ? bn : en);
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

  /* Subject / speed compatibility */
  const [subject, setSubject] = useState("Math");
  const [needWpm, setNeedWpm] = useState(28);
  const ranked = useMemo(() =>
    DEMO_POOL.filter((s) => s.verified && s.grade <= 8).map((s) => {
      const parts: [string, number][] = [];
      if (s.subjects.includes(subject)) parts.push([t("বিষয় মিলেছে", "Subject match"), 35]);
      if (s.symbols && ["Math", "Physics", "Chemistry", "Arabic"].includes(subject)) parts.push([t("সিম্বল চেনে", "Symbol familiarity"), 25]);
      parts.push([t("লেখার গতি", "Writing speed"), Math.max(0, Math.min(25, Math.round((s.wpm / Math.max(needWpm, 1)) * 25)))]);
      parts.push([t("কাছের এলাকা", "Nearby area"), s.km <= 2 ? 15 : s.km <= 5 ? 8 : 3]);
      return { ...s, parts, total: parts.reduce((a, [, v]) => a + v, 0) };
    }).sort((a, b) => b.total - a.total),
  [subject, needWpm, lang]); // eslint-disable-line react-hooks/exhaustive-deps -- t derives from lang

  /* Counterfactual */
  const [radius, setRadius] = useState(2);
  const inRadius = DEMO_POOL.filter((s) => s.verified && s.grade <= 8 && s.km <= radius);
  const wider = DEMO_POOL.filter((s) => s.verified && s.grade <= 8 && s.km <= radius + 3);

  /* Panic shield */
  const [panic, setPanic] = useState<"waiting" | "checked" | "promoted">("waiting");

  /* QR pass */
  const [qr, setQr] = useState("");
  useEffect(() => {
    const payload = JSON.stringify({ v: 1, status: "APPROVED", extraMinutes: 45, policy: "2025.1-BD", exp: "exam-day", demo: true });
    QRCode.toDataURL(payload, { width: 220, margin: 1 }).then(setQr).catch(() => setQr(""));
  }, []);

  /* Voice intake */
  const [voiceText, setVoiceText] = useState("");
  const [voiceConfirmed, setVoiceConfirmed] = useState(false);
  const [listening, setListening] = useState(false);
  const startVoice = () => {
    const w = window as unknown as { webkitSpeechRecognition?: new () => { lang: string; onresult: (e: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void; onend: () => void; start: () => void } };
    if (!w.webkitSpeechRecognition) { setVoiceText(t("এই ব্রাউজারে ভয়েস ইনপুট নেই — নিচে লিখে দিন।", "Voice input unavailable here — type below instead.")); return; }
    const rec = new w.webkitSpeechRecognition();
    rec.lang = lang === "bn" ? "bn-BD" : "en-US";
    setListening(true);
    rec.onresult = (e) => setVoiceText(e.results[0][0].transcript);
    rec.onend = () => setListening(false);
    rec.start();
  };

  /* AAC chat */
  const [chat, setChat] = useState<string[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [piiWarn, setPiiWarn] = useState(false);
  const sendChat = (msg: string) => {
    if (/01[3-9]\d{8}/.test(msg.replace(/[\s-]/g, ""))) { setPiiWarn(true); return; }
    setPiiWarn(false);
    setChat((c) => [...c, msg]);
    setChatInput("");
  };

  /* Pacing */
  const [rate, setRate] = useState(1);
  const speak = () => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t("আজ আমরা গণিতের একটি প্রশ্ন ধীরে ধীরে অনুশীলন করব।", "Today we will practise one mathematics question, slowly."));
    u.lang = lang === "bn" ? "bn-BD" : "en-US";
    u.rate = rate;
    window.speechSynthesis.speak(u);
  };

  /* Accommodation bundle */
  const [bundle, setBundle] = useState<string[]>(["scribe", "extra-time"]);
  const toggleBundle = (k: string) => setBundle((b) => (b.includes(k) ? b.filter((x) => x !== k) : [...b, k]));

  /* Policy simulator */
  const [maxGrade, setMaxGrade] = useState(8);
  const eligible = DEMO_POOL.filter((s) => s.verified && s.grade <= maxGrade).length;

  /* Command palette */
  const [palette, setPalette] = useState(false);
  const paletteRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPalette((p) => !p); }
      if (e.key === "Escape") setPalette(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => { if (palette) paletteRef.current?.focus(); }, [palette]);
  const paletteTrap = useFocusTrap<HTMLDivElement>(palette, () => setPalette(false));

  /* Notice reader (prototype): image stays in this browser tab only —
     never uploaded or stored; no OCR is performed. */
  const [noticeImg, setNoticeImg] = useState<string>("");
  const [noticeText, setNoticeText] = useState("");
  const clearNotice = () => {
    if (noticeImg) URL.revokeObjectURL(noticeImg);
    setNoticeImg("");
    setNoticeText("");
  };
  const readNotice = () => {
    if (!("speechSynthesis" in window) || !noticeText.trim()) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(noticeText.trim());
    u.lang = lang === "bn" ? "bn-BD" : "en-US";
    window.speechSynthesis.speak(u);
  };

  /* Centre accessibility profiles (synthetic demo data) */
  const [centreNeed, setCentreNeed] = useState<string>("all");
  const [centreQuery, setCentreQuery] = useState<string>("");
  const [simLevel, setSimLevel] = useState<"SSC" | "JSC" | "HSC">("SSC");
  const [simDuration, setSimDuration] = useState<number>(180);
  const simExtraMinutes = Math.max(10, Math.round((simDuration / 60) * 15));

  const nav = [
    ["compatibility", t("বিষয় ও গতি ম্যাচিং", "Subject & speed matching")],
    ["counterfactual", t("কেন ম্যাচ নেই?", "Why no match?")],
    ["panic", t("পরীক্ষার দিনের সুরক্ষা", "Exam-day panic shield")],
    ["qr", t("QR পরীক্ষা পাস", "QR exam pass")],
    ["certificate", t("স্বেচ্ছাসেবক সনদ", "Volunteer certificate")],
    ["voice", t("ভয়েস আবেদন", "Voice intake")],
    ["chat", t("সমন্বয় চ্যাট", "Coordination chat")],
    ["pacing", t("ডিকটেশন অনুশীলন", "Dictation practice")],
    ["bundle", t("সহায়তা প্যাকেজ", "Accommodation bundle")],
    ["policy", t("নীতিমালা সিমুলেটর", "Policy simulator")],
    ["analytics", t("চাহিদা বিশ্লেষণ", "Supply–demand analytics")],
    ["notice", t("নোটিশ পাঠক", "Notice reader")],
    ["centres", t("কেন্দ্রের সুবিধা", "Centre accessibility")],
  ] as const;

  const content = (
    <div className="space-y-6 py-2 sm:py-3">
      <header className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="status-badge status-warning">{t("সিন্থেটিক প্রিভিউ", "Interactive preview")}</span>
          <button type="button" onClick={() => setPalette(true)} className="btn-secondary min-h-9 px-3 py-1 text-xs">
            Ctrl+K
          </button>
        </div>
        {!user && <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("সহায়ক টুলস", "Tools & Features")}</h1>}
        <nav aria-label={t("সুবিধার তালিকা", "Feature list")} className="flex flex-wrap gap-1.5">
          {nav.map(([id, label]) => (
            <a
              key={id}
              href={`#${id}`}
              onClick={() => setActiveHash(id)}
              aria-current={activeHash === id ? "true" : undefined}
              className={`${activeHash === id ? "btn-primary" : "btn-secondary"} min-h-9 px-3 py-1.5 text-xs`}
            >
              {label}
            </a>
          ))}
        </nav>
      </header>

      {palette && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-24" role="dialog" aria-modal="true" aria-label={t("কমান্ড প্যালেট", "Command palette")}>
          <div ref={paletteTrap} tabIndex={-1} className="saas-card w-full max-w-md p-4">
            <input ref={paletteRef} className="input-field min-h-12" placeholder={t("খুঁজুন… (Esc চাপলে বন্ধ)", "Search… (Esc to close)")} aria-label={t("খুঁজুন", "Search")} />
            <ul className="mt-3 grid gap-1">
              {nav.map(([id, label]) => (
                <li key={id}><a href={`#${id}`} onClick={() => setPalette(false)} className="btn-secondary min-h-12 w-full justify-start px-4 text-sm">{label}</a></li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <Section id="compatibility" icon={Gauge} title={t("বিষয়, সিম্বল ও লেখার গতির ম্যাচিং", "Subject, symbol & writing-speed matching")}>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-xs font-semibold">{t("পরীক্ষার বিষয়", "Exam subject")}
            <select className="input-field mt-1.5 min-h-12" value={subject} onChange={(e) => setSubject(e.target.value)}>
              {["Math", "Physics", "Chemistry", "Arabic", "Bangla", "English"].map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label className="text-xs font-semibold">{t("প্রয়োজনীয় গতি (শব্দ/মিনিট)", "Needed speed (words/min)")} — {needWpm}
            <input type="range" min={15} max={40} value={needWpm} onChange={(e) => setNeedWpm(Number(e.target.value))} className="mt-3 w-full" />
          </label>
        </div>
        <ul className="mt-5 grid gap-3">
          {ranked.map((s) => (
            <li key={s.alias} className="rounded-xl border border-[var(--color-border)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong>{s.alias}</strong>
                <span className="status-badge status-success">{s.total}% {t("সামঞ্জস্য", "compatible")}</span>
              </div>
              <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
                {t("শ্রেণি", "Class")} {s.grade} · {s.area} · {s.wpm} WPM ({t("নিজে জানানো", "self-declared")}) · {s.subjects.join(", ")}
              </p>
              <p className="mt-1 text-xs text-[var(--color-text-muted)]">{s.parts.map(([k, v]) => `${k} +${v}`).join(" · ")}</p>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-[var(--color-text-muted)]">{t("শ্রেণি ৯-এর প্রার্থী নীতিমালায় বাদ — গতি বেশি হলেও নয়।", "The Class 9 candidate is excluded by policy, however fast they write.")}</p>
      </Section>

      <Section id="counterfactual" icon={Sparkles} title={t("কেন ম্যাচ পাওয়া যাচ্ছে না?", "Why is there no match?")}>
        <label className="text-xs font-semibold">{t("খোঁজার দূরত্ব (কিমি)", "Search radius (km)")} — {radius}
          <input type="range" min={1} max={8} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="mt-3 w-full max-w-md" />
        </label>
        <p className="mt-4 text-sm" role="status">
          {inRadius.length > 0
            ? t(`এই দূরত্বে ${inRadius.length} জন যাচাইকৃত শ্রুতিলেখক আছেন।`, `${inRadius.length} verified scribe(s) within this radius.`)
            : t("এই দূরত্বে কেউ নেই।", "Nobody within this radius.")}
          {" "}{t(`আরও ৩ কিমি বাড়ালে ${wider.length} জন পাওয়া যাবে। নীতিমালার শ্রেণি-সীমা কখনো শিথিল করা হয় না।`,
                  `Widening by 3 km finds ${wider.length}. The policy grade limit is never relaxed.`)}
        </p>
      </Section>

      <Section id="panic" icon={ShieldAlert} title={t("পরীক্ষার দিনের সুরক্ষা (T-2 ঘণ্টা চেক-ইন)", "Exam-day panic shield (T-2h check-in)")}>
        <p className="text-sm text-[var(--color-text-secondary)]" role="status">
          {panic === "waiting" && t("মূল শ্রুতিলেখকের চেক-ইনের অপেক্ষা…", "Waiting for the primary scribe to check in…")}
          {panic === "checked" && t("মূল শ্রুতিলেখক চেক-ইন করেছেন। সব ঠিক আছে।", "Primary scribe checked in. All set.")}
          {panic === "promoted" && t("ব্যাকআপ শ্রুতিলেখক দায়িত্ব নিয়েছেন। Replacement slip তৈরি। [ডেমো]", "Backup scribe promoted. Replacement slip generated. [Demo]")}
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" className="btn-primary min-h-12 px-5" onClick={() => setPanic("checked")}>{t("চেক-ইন করুন", "Check in")}</button>
          <button type="button" className="btn-secondary min-h-12 px-5" onClick={() => { if (window.confirm(t("জরুরি বাতিল নিশ্চিত করুন?", "Confirm emergency cancel?"))) setPanic("promoted"); }}>
            {t("জরুরি বাতিল", "Emergency cancel")}
          </button>
          <button type="button" className="btn-secondary min-h-12 px-5" onClick={() => setPanic("waiting")}>{t("আবার শুরু", "Reset demo")}</button>
        </div>
      </Section>

      <div className="grid gap-8 lg:grid-cols-2">
        <Section id="qr" icon={QrCode} title={t("QR পরীক্ষা পাস (ব্যক্তিগত তথ্য ছাড়া)", "QR exam pass (zero PII)")}>
          <div className="flex flex-wrap items-center gap-5">
            {qr ? <NextImage unoptimized src={qr} alt={t("QR কোড: অনুমোদিত, অতিরিক্ত ৪৫ মিনিট, নীতিমালা ২০২৫.১", "QR code: approved, +45 minutes, policy 2025.1")} width={180} height={180} className="rounded-xl border border-[var(--color-border)] bg-white p-2" /> : null}
            <ul className="text-sm leading-relaxed">
              <li>✓ {t("অবস্থা: কর্তৃপক্ষ অনুমোদিত", "Status: Authority approved")}</li>
              <li>✓ {t("অতিরিক্ত সময়: +৪৫ মিনিট", "Extra time: +45 minutes")}</li>
              <li>✓ {t("নীতিমালা: ২০২৫.১", "Policy: 2025.1-BD")}</li>
              <li>✕ {t("নাম, ফোন, প্রতিবন্ধকতার ধরন — কিছুই নেই", "No name, phone or disability type")}</li>
            </ul>
          </div>
          <p className="mt-3 text-xs text-[var(--color-text-muted)]">
            {t("অনুমোদিত পরীক্ষার স্বাক্ষরিত পাস কর্তৃপক্ষ ডাউনলোড করতে পারে। এই উদাহরণটি স্বাক্ষরহীন।",
               "Authorities can download a signed pass for an approved exam. This example is unsigned.")}
          </p>
        </Section>

        <Section id="certificate" icon={Award} title={t("স্বেচ্ছাসেবক সনদ", "Volunteer ECA certificate")}>
          <div className="rounded-xl border-2 border-dashed border-[var(--color-border-strong)] p-5 text-center">
            <Award className="mx-auto h-8 w-8 text-[var(--color-brand-primary)]" aria-hidden="true" />
            <p className="mt-2 font-bold">{t("কমিউনিটি সার্ভিস সনদ", "Community Service Certificate")}</p>
            <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
              {t("পরীক্ষা শেষে কর্তৃপক্ষ নিশ্চিত করলে শ্রুতিলেখক QR-যাচাইযোগ্য সনদ পাবেন — CV-তে ব্যবহারের জন্য। প্রতিষ্ঠানের ক্রেডিট প্রতিষ্ঠানের সিদ্ধান্ত। [ডেমো]",
                 "After the authority confirms completion, the scribe receives a QR-verifiable certificate for their CV. Institutional credit remains the institution's decision. [Demo]")}
            </p>
          </div>
        </Section>
      </div>

      <Section id="voice" icon={Mic} title={t("ভয়েসে আবেদন (খসড়া, আপনি নিশ্চিত করবেন)", "Voice intake (draft — you confirm)")}>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn-primary min-h-12 px-5" onClick={startVoice} aria-pressed={listening}>
            <Mic className="h-4 w-4" aria-hidden="true" /> {listening ? t("শুনছি…", "Listening…") : t("বলুন", "Speak")}
          </button>
        </div>
        <label className="mt-4 block text-xs font-semibold">{t("খসড়া (লিখেও দেওয়া যাবে)", "Draft (typing works too)")}
          <textarea className="input-field mt-1.5 min-h-24" value={voiceText} onChange={(e) => { setVoiceText(e.target.value); setVoiceConfirmed(false); }}
            placeholder={t("যেমন: ১৫ জানুয়ারি SSC গণিত পরীক্ষা, মিরপুর কেন্দ্র", "e.g. SSC Math exam on 15 January, Mirpur centre")} />
        </label>
        <button type="button" className="btn-secondary mt-3 min-h-12 px-5" disabled={!voiceText.trim()} onClick={() => setVoiceConfirmed(true)}>
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> {t("শুনে নিশ্চিত করুন", "Confirm draft")}
        </button>
        {voiceConfirmed && <p className="mt-3 text-sm" role="status">{t("খসড়া নিশ্চিত হয়েছে। এবার আবেদন ফর্মে যাবে। [ডেমো]", "Draft confirmed. It would now fill the request form. [Demo]")}</p>}
      </Section>

      <Section id="chat" icon={ClipboardList} title={t("সমন্বয় চ্যাট (অনুমোদনের পর)", "Coordination chat (after approval)")}>
        <div className="flex flex-wrap gap-2" aria-label={t("তৈরি বার্তা", "Preset messages")}>
          {[t("আমি কেন্দ্রের গেটে আছি", "I am at the centre gate"), t("আজ প্র্যাকটিস করব?", "Shall we practise today?"), t("জরুরি: ব্যাকআপ দরকার", "Urgent: backup needed")].map((m) => (
            <button key={m} type="button" className="btn-secondary min-h-12 px-4 text-sm" onClick={() => sendChat(m)}>{m}</button>
          ))}
        </div>
        <ul className="mt-4 grid gap-2" aria-live="polite">
          {chat.map((m, i) => <li key={i} className="rounded-xl bg-[var(--color-bg-elevated)] px-4 py-3 text-sm">{m}</li>)}
        </ul>
        {piiWarn && <p className="mt-3 text-sm font-semibold text-[var(--color-danger)]" role="alert">{t("ফোন নম্বর শেয়ার করা যাবে না — নিরাপত্তার জন্য আটকানো হয়েছে।", "Phone numbers cannot be shared — blocked for safety.")}</p>}
        <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (chatInput.trim()) sendChat(chatInput.trim()); }}>
          <input className="input-field min-h-12 flex-1" value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder={t("বার্তা লিখুন", "Write a message")} aria-label={t("বার্তা", "Message")} />
          <button type="submit" className="btn-primary min-h-12 px-5">{t("পাঠান", "Send")}</button>
        </form>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Link href="/support" className="btn-secondary min-h-12 px-4 text-sm">{t("অভিযোগ জানান", "Report a problem")}</Link>
          <p className="text-xs text-[var(--color-text-muted)]">{t("[ডেমো প্রোটোটাইপ] বার্তা কারো কাছে যায় না। আসল চ্যাট কর্তৃপক্ষের অনুমোদনের পরেই খুলবে।", "[Demo prototype] Messages go to nobody. Real chat opens only after authority approval.")}</p>
        </div>
      </Section>

      <div className="grid gap-8 lg:grid-cols-2">
        <Section id="pacing" icon={Volume2} title={t("ডিকটেশন অনুশীলন", "Dictation pacing practice")}>
          <div className="flex flex-wrap items-center gap-3">
            {[0.75, 1, 1.25].map((r) => (
              <button key={r} type="button" aria-pressed={rate === r} onClick={() => setRate(r)}
                className={`${rate === r ? "btn-primary" : "btn-secondary"} min-h-12 px-5`}>{r}×</button>
            ))}
            <button type="button" className="btn-primary min-h-12 px-5" onClick={speak}>
              <Volume2 className="h-4 w-4" aria-hidden="true" /> {t("শুনুন", "Play")}
            </button>
          </div>
        </Section>

        <Section id="bundle" icon={Wand2} title={t("সহায়তা প্যাকেজ", "Accommodation bundle")}>
          <div className="grid gap-2 sm:grid-cols-2">
            {[
              ["scribe", t("শ্রুতিলেখক", "Scribe")], ["extra-time", t("অতিরিক্ত সময়", "Extra time")],
              ["large-print", t("বড় হরফের প্রশ্ন", "Large print")], ["braille", t("ব্রেইল", "Braille")],
              ["reader", t("পাঠক", "Reader")], ["quiet-room", t("নিরিবিলি কক্ষ", "Quiet room")],
              ["rest-break", t("বিশ্রাম বিরতি", "Rest breaks")], ["ground-floor", t("নিচতলায় আসন", "Ground-floor seat")],
            ].map(([k, label]) => (
              <button key={k} type="button" aria-pressed={bundle.includes(k)} onClick={() => toggleBundle(k)}
                className={`${bundle.includes(k) ? "btn-primary" : "btn-secondary"} min-h-12 justify-start px-4 text-sm`}>
                {bundle.includes(k) ? "✓ " : ""}{label}
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs text-[var(--color-text-muted)]">{t("নির্বাচিত সহায়তা আবেদনপত্রের খসড়ায় যোগ হবে; অনুমোদন কর্তৃপক্ষের।", "Selected support goes into the application draft; approval rests with the authority.")}</p>
        </Section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section id="policy" icon={BarChart3} title={t("নীতিমালা সিমুলেটর", "Policy simulator")}>
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-semibold">
                {t("পরীক্ষার স্তর", "Exam level")}
                <select
                  value={simLevel}
                  onChange={(e) => {
                    const lv = e.target.value as "SSC" | "JSC" | "HSC";
                    setSimLevel(lv);
                    setMaxGrade(lv === "JSC" ? 6 : lv === "HSC" ? 10 : 8);
                  }}
                  className="input-field mt-1 min-h-10 text-xs"
                >
                  <option value="JSC">JSC (baseline Class 6)</option>
                  <option value="SSC">SSC (official Class 8)</option>
                  <option value="HSC">HSC (configurable Class 10)</option>
                </select>
              </label>
              <label className="text-xs font-semibold">
                {t("পরীক্ষার সময়", "Duration")} — {simDuration} min
                <input
                  type="range"
                  min={30}
                  max={240}
                  step={15}
                  value={simDuration}
                  onChange={(e) => setSimDuration(Number(e.target.value))}
                  className="mt-2.5 w-full"
                />
              </label>
            </div>
            <label className="block text-xs font-semibold">
              {t("সর্বোচ্চ শ্রুতিলেখক শ্রেণি", "Max scribe class")} — Class {maxGrade}
              <input type="range" min={6} max={12} value={maxGrade} onChange={(e) => setMaxGrade(Number(e.target.value))} className="mt-2 w-full" />
            </label>
            <div className="grid grid-cols-3 gap-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-3 text-center">
              <div>
                <div className="text-[10px] font-semibold uppercase text-[var(--color-text-muted)]">{t("যোগ্য পুল", "Eligible")}</div>
                <div className="mt-0.5 text-lg font-bold text-[var(--color-brand-primary)]">{eligible} / {DEMO_POOL.length}</div>
              </div>
              <div>
                <div className="text-[10px] font-semibold uppercase text-[var(--color-text-muted)]">{t("অতিরিক্ত সময়", "Extra time")}</div>
                <div className="mt-0.5 text-lg font-bold text-[var(--color-success)]">+{simExtraMinutes}m</div>
              </div>
              <div>
                <div className="text-[10px] font-semibold uppercase text-[var(--color-text-muted)]">{t("মোট সময়", "Total")}</div>
                <div className="mt-0.5 text-lg font-bold">{simDuration + simExtraMinutes}m</div>
              </div>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] font-medium text-[var(--color-text-muted)]">
                <span>{simLevel} pool coverage</span>
                <span>{Math.round((eligible / DEMO_POOL.length) * 100)}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-[var(--color-bg-elevated)]">
                <div className="h-full rounded-full bg-[var(--color-brand-primary)] transition-all" style={{ width: `${Math.round((eligible / DEMO_POOL.length) * 100)}%` }} />
              </div>
            </div>
            <p className="text-[11px] text-[var(--color-text-muted)]">
              {t("সিন্থেটিক পুল • 15 min/hr, সর্বনিম্ন 10 min।", "Synthetic pool • 15 min/hr rule, minimum 10 min.")}
            </p>
          </div>
        </Section>

        <Section id="analytics" icon={BarChart3} title={t("চাহিদা ও জোগান", "Supply–demand analytics")}>
          <ul className="grid gap-3">
            {[["Mirpur", 4, 6], ["Uttara", 2, 5], ["Dhanmondi", 3, 3]].map(([area, supply, demand]) => (
              <li key={area as string} className="text-sm">
                <div className="flex justify-between"><span>{area}</span><span>{t("জোগান", "Supply")} {supply} · {t("চাহিদা", "Demand")} {demand}</span></div>
                <div className="mt-1 h-3 overflow-hidden rounded-full bg-[var(--color-bg-elevated)]" role="img" aria-label={`${area}: supply ${supply} of demand ${demand}`}>
                  <div className="h-full bg-[var(--color-brand-primary)]" style={{ width: `${Math.min(100, (Number(supply) / Number(demand)) * 100)}%` }} />
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-[var(--color-text-muted)]">{t("[সিন্থেটিক ডেমো] বোর্ড গ্রহণ করলে জেলাভিত্তিক আসল চিত্র আসবে।", "[Synthetic demo] District-level reality arrives with board adoption.")}</p>
        </Section>
      </div>

      <Section id="notice" icon={ClipboardList} title={t("নোটিশ পাঠক", "Notice reader")}>
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            <label className="block text-xs font-semibold">
              {t("ছবি প্রিভিউ (শুধু ব্রাউজারে)", "Image preview (local only)")}
              <input
                type="file"
                accept="image/*"
                className="input-field mt-1.5 min-h-10 text-xs"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (noticeImg) URL.revokeObjectURL(noticeImg);
                  setNoticeImg(file ? URL.createObjectURL(file) : "");
                }}
              />
            </label>
            {noticeImg ? (
              <NextImage unoptimized width={640} height={360} src={noticeImg} alt={t("নোটিশের ছবি", "Selected notice image")} className="max-h-48 w-full rounded-xl border border-[var(--color-border)] object-contain bg-[var(--color-bg-elevated)] p-2" />
            ) : (
              <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] text-xs text-[var(--color-text-muted)]">
                {t("কোনো ছবি আপলোড হয় না (OCR নেই)", "Local preview only — never uploaded")}
              </div>
            )}
          </div>
          <div className="flex flex-col justify-between gap-3 lg:col-span-7">
            <label className="block text-xs font-semibold">
              {t("নোটিশের লেখা", "Notice text")}
              <textarea
                className="input-field mt-1.5 min-h-36 text-sm"
                value={noticeText}
                onChange={(e) => setNoticeText(e.target.value)}
                placeholder={t("যেমন: আগামীকাল সকাল ১০টায় SSC গণিত পরীক্ষা…", "Paste or type exam notice text…")}
              />
            </label>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-primary min-h-10 px-4 text-xs" disabled={!noticeText.trim()} onClick={readNotice}>
                <Volume2 className="h-4 w-4" aria-hidden="true" /> {t("শুনুন", "Read aloud")}
              </button>
              <button type="button" className="btn-secondary min-h-10 px-4 text-xs" onClick={clearNotice}>
                {t("মুছুন", "Clear")}
              </button>
            </div>
          </div>
        </div>
      </Section>

      <Section id="centres" icon={Gauge} title={t("কেন্দ্রের সুবিধা", "Centre access")}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <input
            value={centreQuery}
            onChange={(e) => setCentreQuery(e.target.value)}
            placeholder={t("কেন্দ্র বা এলাকা খুঁজুন...", "Search centre or area...")}
            className="input-field max-w-xs min-h-10 text-xs"
          />
          <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("সুবিধা অনুযায়ী ছাঁকুন", "Filter by facility")}>
            {[
              ["all", t("সব", "All")],
              ["ramp", t("র‍্যাম্প", "Ramp")],
              ["lift", t("লিফট", "Lift")],
              ["quiet", t("নিরিবিলি কক্ষ", "Quiet room")],
              ["largePrint", t("বড় হরফ", "Large print")],
            ].map(([k, label]) => (
              <button
                key={k}
                type="button"
                aria-pressed={centreNeed === k}
                onClick={() => setCentreNeed(k)}
                className={`${centreNeed === k ? "btn-primary" : "btn-secondary"} min-h-9 rounded-full px-3 text-xs`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { name: t("মিরপুর সরকারি উচ্চ বিদ্যালয় কেন্দ্র", "Mirpur Govt High School Centre"), area: "Mirpur, Dhaka", seats: 24, ramp: true, lift: false, quiet: true, largePrint: true },
            { name: t("উত্তরা মডেল কলেজ কেন্দ্র", "Uttara Model College Centre"), area: "Uttara, Dhaka", seats: 30, ramp: true, lift: true, quiet: false, largePrint: true },
            { name: t("ধানমন্ডি গার্লস স্কুল কেন্দ্র", "Dhanmondi Girls School Centre"), area: "Dhanmondi, Dhaka", seats: 18, ramp: false, lift: true, quiet: true, largePrint: false },
          ]
            .filter((c) => {
              const q = centreQuery.trim().toLowerCase();
              const okQ = !q || c.name.toLowerCase().includes(q) || c.area.toLowerCase().includes(q);
              const okF = centreNeed === "all" || c[centreNeed as "ramp" | "lift" | "quiet" | "largePrint"];
              return okQ && okF;
            })
            .map((c) => (
              <li key={c.name} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <strong className="text-sm">{c.name}</strong>
                    <p className="text-[11px] text-[var(--color-text-muted)]">{c.area} • {c.seats} {t("আসন", "seats")}</p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5 text-[10px] font-semibold">
                  {([
                    ["ramp", t("র‍্যাম্প", "Ramp"), c.ramp],
                    ["lift", t("লিফট", "Lift"), c.lift],
                    ["quiet", t("নিরিবিলি কক্ষ", "Quiet room"), c.quiet],
                    ["largePrint", t("বড় হরফ", "Large print"), c.largePrint],
                  ] as const).map(([key, label, ok]) => (
                    <span key={key} className={`status-badge ${ok ? "status-success" : "border-[var(--color-border)] text-[var(--color-text-muted)] opacity-60"}`}>
                      {ok ? "✓" : "—"} {label}
                    </span>
                  ))}
                </div>
              </li>
            ))}
        </ul>
        <p className="mt-3 text-[11px] text-[var(--color-text-muted)]">
          {t("সিন্থেটিক নমুনা ডেটা — চূড়ান্ত তথ্য বোর্ড যাচাইয়ের পর।", "Synthetic sample centres — official verification required.")}
        </p>
      </Section>
    </div>
  );

  if (user) {
    return (
      <DashboardShell
        title={t("টুলস ও সুবিধা", "Tools & Features")}
        subtitle={t("নীতিমালা সিমুলেটর, ভয়েস, QR পাস ও সহায়ক টুলস", "Policy simulator, voice, QR pass & assistive tools")}
      >
        {content}
      </DashboardShell>
    );
  }
  return content;
}
