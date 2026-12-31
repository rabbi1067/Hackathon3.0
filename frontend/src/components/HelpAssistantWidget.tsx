"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { ArrowUp, MessageSquareText, X } from "lucide-react";
import { useApp } from "@/shared/components/AppContext";
import { BrandLogo } from "@/components/BrandLogo";
import { apiRequest } from "@/shared/lib/api";

export const OPEN_ASSISTANT_EVENT = "shrutisathi:open-assistant";

export function openHelpAssistant() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(OPEN_ASSISTANT_EVENT));
  }
}

interface ChatMsg {
  role: "user" | "assistant";
  text: string;
  mode?: "GEMINI" | "LOCAL_FAQ";
}

export function HelpAssistantWidget() {
  const { lang } = useApp();
  const isBn = lang === "bn";
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"GEMINI" | "LOCAL_FAQ">("LOCAL_FAQ");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    apiRequest<{ provider: "GEMINI" | "LOCAL_FAQ" }>("/api/v1/public/assistant/status")
      .then((s) => setMode(s.provider))
      .catch(() => setMode("LOCAL_FAQ"));
  }, []);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN_ASSISTANT_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_ASSISTANT_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  const ask = async (raw: string) => {
    const text = raw.trim();
    if (text.length < 2 || busy) return;
    setInput("");
    setMessages((prev) => [...prev, { role: "user", text }]);
    setBusy(true);
    try {
      const res = await apiRequest<{ reply: string; mode: "GEMINI" | "LOCAL_FAQ" }>(
        "/api/v1/public/assistant",
        {
          method: "POST",
          body: JSON.stringify({ message: text, lang }),
        }
      );
      setMode(res.mode);
      setMessages((prev) => [...prev, { role: "assistant", text: res.reply, mode: res.mode }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: isBn
            ? "দুঃখিত, এই মুহূর্তে উত্তর দেওয়া যায়নি। একটু পরে আবার চেষ্টা করুন অথবা /docs দেখুন।"
            : "Sorry, could not respond right now. Try again shortly or visit /docs.",
          mode: "LOCAL_FAQ",
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void ask(input);
  };

  const quickChips = isBn
    ? ["SSC সর্বোচ্চ শ্রেণি কত?", "১৮০ মিনিটে অতিরিক্ত সময় কত?", "ব্যাকআপ কীভাবে কাজ করে?", "ডেমো লগইন তথ্য"]
    : ["SSC max scribe class?", "Extra time for 180 min?", "How does backup work?", "Demo login info"];

  const panelBody = (
    <>
      {/* Header (drag handle sits seamlessly inside the dark top bar on mobile) */}
      <div className="bg-[var(--color-sidebar-bg)] px-4 pb-3 pt-2.5 text-white lg:pt-3">
        <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-white/25 lg:hidden" aria-hidden="true" />
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <BrandLogo size={32} />
            <div className="min-w-0">
              <div className="truncate text-sm font-bold">{isBn ? "শ্রুতিসাথী হেল্প" : "ShrutiSathi Help"}</div>
              <div className="text-[10px] font-medium text-[#86d8a6]">
                {mode === "GEMINI" ? "Gemini Live API" : isBn ? "পলিসি FAQ মোড" : "Policy FAQ Mode"}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={isBn ? "বন্ধ করুন" : "Close assistant"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-300 transition hover:bg-white/15 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-4 text-xs" aria-live="polite">
        {messages.length === 0 ? (
          <div className="space-y-3">
            <p className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-3.5 text-sm leading-relaxed text-[var(--color-text-secondary)]">
              {isBn
                ? "পরীক্ষার নিয়ম, অতিরিক্ত সময় বা ডেমো অ্যাকাউন্ট সম্পর্কে যেকোনো প্রশ্ন করুন।"
                : "Ask about scribe eligibility, extra time math, backup rules, or demo login."}
            </p>
            <div className="flex flex-wrap gap-2">
              {quickChips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => void ask(chip)}
                  className="rounded-full border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-primary)] transition hover:border-[var(--color-brand-primary)] hover:text-[var(--color-brand-primary)]"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                  m.role === "user"
                    ? "bg-[var(--color-brand-primary)] text-[var(--color-brand-primary-text)]"
                    : "border border-[var(--color-border)] bg-[var(--color-bg-elevated)] text-[var(--color-text-primary)]"
                }`}
              >
                {m.text}
              </div>
            </div>
          ))
        )}
        {busy && (
          <div className="text-xs text-[var(--color-text-muted)]">
            {isBn ? "উত্তর তৈরি হচ্ছে..." : "Thinking..."}
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Modern Pill Composer with Crisp Circular Send Button */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-[var(--color-border)] bg-[var(--color-surface)] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      >
        <div className="flex items-center gap-2 rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] py-1.5 pl-4 pr-1.5 transition focus-within:border-[var(--color-brand-primary)] focus-within:ring-2 focus-within:ring-[var(--color-brand-primary)]/20">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={500}
            placeholder={isBn ? "যেকোনো প্রশ্ন লিখুন..." : "Ask a question..."}
            aria-label={isBn ? "প্রশ্ন লিখুন" : "Ask a question"}
            className="min-w-0 flex-1 bg-transparent text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy || input.trim().length < 2}
            aria-label={isBn ? "পাঠান" : "Send message"}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-brand-primary)] text-[var(--color-brand-primary-text)] shadow-sm transition hover:scale-105 hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100"
          >
            <ArrowUp className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
          </button>
        </div>
      </form>
    </>
  );

  return (
    <>
      {/* Mobile: Native App-Style Full-Width Bottom Sheet (NO floating corner bubble!) */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/55 backdrop-blur-xs lg:hidden no-print">
          <button
            type="button"
            aria-label={isBn ? "বন্ধ করুন" : "Close backdrop"}
            className="absolute inset-0 cursor-default"
            onClick={() => setOpen(false)}
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-label={isBn ? "শ্রুতিসাথী হেল্প অ্যাসিস্ট্যান্ট" : "ShrutiSathi Help Assistant"}
            className="relative z-10 flex h-[60dvh] max-h-[500px] w-full flex-col overflow-hidden rounded-t-3xl border-t border-[var(--color-border-strong)] bg-[var(--color-surface)] shadow-2xl"
          >
            {panelBody}
          </section>
        </div>
      )}

      {/* Desktop: Crisp Bottom-Right Floating Pill & Compact Drawer */}
      {open && (
        <button
          type="button"
          aria-label={isBn ? "সহকারী বন্ধ করুন" : "Close assistant"}
          className="fixed inset-0 z-40 hidden cursor-default bg-black/30 lg:block no-print"
          onClick={() => setOpen(false)}
        />
      )}
      <div className="fixed bottom-6 right-6 z-50 hidden lg:block no-print">
        {open && (
          <section
            role="dialog"
            aria-modal="true"
            aria-label={isBn ? "শ্রুতিসাথী হেল্প অ্যাসিস্ট্যান্ট" : "ShrutiSathi Help Assistant"}
            className="mb-3 flex h-[440px] w-[360px] flex-col overflow-hidden rounded-2xl border border-[var(--color-border-strong)] bg-[var(--color-surface)] shadow-2xl"
          >
            {panelBody}
          </section>
        )}

        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label={isBn ? "হেল্প অ্যাসিস্ট্যান্ট খুলুন" : "Toggle help assistant"}
          className="flex h-12 items-center gap-2 rounded-full border border-[var(--color-brand-primary)]/40 bg-[var(--color-brand-primary)] px-4 text-xs font-bold text-[var(--color-brand-primary-text)] shadow-lg transition hover:scale-105 hover:opacity-95"
        >
          {open ? <X className="h-4 w-4" /> : <MessageSquareText className="h-4 w-4" />}
          <span>{isBn ? "সাহায্য" : "Help"}</span>
        </button>
      </div>
    </>
  );
}
