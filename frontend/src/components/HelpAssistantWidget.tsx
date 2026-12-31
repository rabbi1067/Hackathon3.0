"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { MessageSquareText, Send, Sparkles, X } from "lucide-react";
import { useApp } from "@/shared/components/AppContext";
import { apiRequest } from "@/shared/lib/api";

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

  return (
    <div className="fixed bottom-20 right-4 z-40 no-print lg:bottom-6 lg:right-6">
      {open && (
        <section
          role="dialog"
          aria-label={isBn ? "শ্রুতিসাথী হেল্প অ্যাসিস্ট্যান্ট" : "ShrutiSathi Help Assistant"}
          className="mb-3 flex h-[430px] w-[min(350px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-[var(--color-border-strong)] bg-[var(--color-surface)] shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-[var(--color-border)] bg-[var(--color-sidebar-bg)] px-4 py-3 text-white">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0e5c45] text-[#f5b82e]">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </span>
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
              className="rounded-lg p-1 text-slate-300 transition hover:bg-white/15 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-3.5 text-xs" aria-live="polite">
            {messages.length === 0 ? (
              <div className="space-y-3">
                <p className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-3 leading-relaxed text-[var(--color-text-secondary)]">
                  {isBn
                    ? "পরীক্ষার নিয়ম, অতিরিক্ত সময় বা ডেমো অ্যাকাউন্ট সম্পর্কে যেকোনো প্রশ্ন করুন।"
                    : "Ask about scribe eligibility, extra time math, backup rules, or demo login."}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {quickChips.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => void ask(chip)}
                      className="rounded-full border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--color-text-primary)] transition hover:border-[var(--color-brand-primary)] hover:text-[var(--color-brand-primary)]"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m, i) => (
                <div
                  key={i}
                  className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3 py-2 leading-relaxed ${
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
              <div className="text-[11px] text-[var(--color-text-muted)]">
                {isBn ? "উত্তর তৈরি হচ্ছে..." : "Thinking..."}
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Input */}
          <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-[var(--color-border)] p-2.5">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={500}
              placeholder={isBn ? "প্রশ্ন লিখুন..." : "Ask a question..."}
              aria-label={isBn ? "প্রশ্ন লিখুন" : "Ask a question"}
              className="input-field min-h-9 flex-1 py-1.5 text-xs"
            />
            <button
              type="submit"
              disabled={busy || input.trim().length < 2}
              aria-label={isBn ? "পাঠান" : "Send"}
              className="btn-primary h-9 w-9 shrink-0 rounded-xl p-0 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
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
        <span className="hidden sm:inline">{isBn ? "সাহায্য" : "Help"}</span>
      </button>
    </div>
  );
}
