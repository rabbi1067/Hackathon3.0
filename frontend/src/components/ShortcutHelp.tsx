"use client";

import { useEffect, useRef, useState } from "react";
import { useApp } from "@/shared/components/AppContext";

export function ShortcutHelp() {
  const { lang } = useApp();
  const t = (bn: string, en: string) => (lang === "bn" ? bn : en);
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        return;
      }
      if (e.key !== "?") return;
      const el = e.target as HTMLElement | null;
      if (
        el &&
        (el.tagName === "INPUT" ||
          el.tagName === "TEXTAREA" ||
          el.tagName === "SELECT" ||
          el.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      setOpen(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (open) closeRef.current?.focus();
  }, [open]);

  if (!open) return null;

  const rows: Array<[string, string]> = [
    ["?", t("এই কীবোর্ড সাহায্য খুলুন", "Open this keyboard help")],
    ["Esc", t("এই ডায়ালগ বন্ধ করুন", "Close this dialog")],
    ["Tab / Shift+Tab", t("পরবর্তী / আগের উপাদানে যান", "Move to next / previous element")],
    ["Enter / Space", t("বোতাম বা লিংক চালু করুন", "Activate a button or link")],
    ["Tab (first)", t("মূল কনটেন্টে যাওয়ার skip-link", "Skip link to main content")],
  ];

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
      onClick={() => setOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t("কীবোর্ড শর্টকাট", "Keyboard shortcuts")}
        className="w-full max-w-md rounded-2xl border border-[var(--color-border-strong)] bg-[var(--color-surface)] p-6 text-[var(--color-text-primary)] shadow-[var(--shadow-elevated)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="text-lg font-bold">
            {t("কীবোর্ড শর্টকাট", "Keyboard shortcuts")}
          </h2>
          <button
            ref={closeRef}
            type="button"
            className="btn-secondary px-3 py-1.5 text-sm"
            onClick={() => setOpen(false)}
          >
            {t("বন্ধ করুন", "Close")} (Esc)
          </button>
        </div>
        <dl className="space-y-2.5 text-sm">
          {rows.map(([key, label]) => (
            <div key={key + label} className="flex items-center justify-between gap-4">
              <dt>
                <kbd className="rounded-md border border-[var(--color-border-strong)] bg-[var(--color-surface-hover)] px-2 py-0.5 font-mono text-xs font-bold">
                  {key}
                </kbd>
              </dt>
              <dd className="text-right text-[var(--color-text-secondary)]">{label}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-xs text-[var(--color-text-muted)]">
          {t(
            "টাইপ করার ঘরে থাকলে ? চাপলে এই ডায়ালগ খুলবে না।",
            "Pressing ? while typing in a field will not open this dialog."
          )}
        </p>
      </div>
    </div>
  );
}
