"use client";

import { useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { useApp } from "@/shared/components/AppContext";

interface ListenButtonProps {
  text: string;
  labelBn?: string;
  labelEn?: string;
  className?: string;
}

/**
 * Browser-native Web Speech API read-aloud control for screen-reader & low-vision users.
 * Zero external API keys required; gracefully degrades if unsupported.
 */
export function ListenButton({
  text,
  labelBn = "শুনুন",
  labelEn = "Listen",
  className = "",
}: ListenButtonProps) {
  const { lang, announce } = useApp();
  const [speaking, setSpeaking] = useState(false);

  const toggle = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      announce(lang === "bn" ? "এই ব্রাউজারে অডিও রিডার সাপোর্ট করে না" : "Speech synthesis is not supported in this browser");
      return;
    }
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang === "bn" ? "bn-BD" : "en-US";
    utterance.rate = 0.95;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={speaking}
      aria-label={speaking ? "Stop reading aloud" : lang === "bn" ? `${labelBn}: লেখাটি শুনুন` : `${labelEn}: read aloud`}
      className={`inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] px-3 py-1 text-xs font-semibold text-[var(--color-text-primary)] transition hover:border-[var(--color-brand-primary)] hover:text-[var(--color-brand-primary)] ${className}`}
    >
      {speaking ? (
        <VolumeX className="h-3.5 w-3.5 text-[var(--color-danger)]" aria-hidden="true" />
      ) : (
        <Volume2 className="h-3.5 w-3.5 text-[var(--color-brand-primary)]" aria-hidden="true" />
      )}
      <span>{speaking ? (lang === "bn" ? "থামুন" : "Stop") : lang === "bn" ? labelBn : labelEn}</span>
    </button>
  );
}
