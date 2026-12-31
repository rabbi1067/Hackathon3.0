"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";

type ToastKind = "success" | "error" | "warning" | "info";

interface ToastItem {
  id: number;
  kind: ToastKind;
  message: string;
}

interface ToastContextValue {
  pushToast: (message: string, kind?: ToastKind) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const KIND_STYLE: Record<ToastKind, string> = {
  success:
    "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-500/60 dark:bg-[#07261c] dark:text-emerald-200",
  error:
    "border-red-300 bg-red-50 text-red-900 dark:border-red-500/60 dark:bg-[#2a0e12] dark:text-red-200",
  warning:
    "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-500/60 dark:bg-[#2b1f08] dark:text-amber-200",
  info:
    "border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-text-primary)]",
};

const ICON_COLOR: Record<ToastKind, string> = {
  success: "text-emerald-600 dark:text-emerald-400",
  error: "text-red-600 dark:text-red-400",
  warning: "text-amber-600 dark:text-amber-400",
  info: "text-[var(--color-brand-primary)]",
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const remove = useCallback((id: number) => {
    setItems((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (message: string, kind: ToastKind = "info") => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setItems((prev) => [...prev.slice(-3), { id, kind, message }]);
      setTimeout(() => remove(id), 4500);
    },
    [remove],
  );

  return (
    <ToastContext.Provider value={{ pushToast }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed right-4 top-20 z-[120] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2 no-print"
      >
        {items.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-2.5 rounded-xl border p-3.5 text-sm font-semibold shadow-2xl ${KIND_STYLE[t.kind]}`}
          >
            {t.kind === "success" && <CheckCircle2 className={`mt-0.5 h-4 w-4 shrink-0 ${ICON_COLOR.success}`} />}
            {t.kind === "error" && <XCircle className={`mt-0.5 h-4 w-4 shrink-0 ${ICON_COLOR.error}`} />}
            {t.kind === "warning" && <AlertTriangle className={`mt-0.5 h-4 w-4 shrink-0 ${ICON_COLOR.warning}`} />}
            {t.kind === "info" && <Info className={`mt-0.5 h-4 w-4 shrink-0 ${ICON_COLOR.info}`} />}
            <span className="flex-1 leading-snug">{t.message}</span>
            <button
              type="button"
              onClick={() => remove(t.id)}
              className="rounded p-0.5 opacity-75 transition hover:opacity-100"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}
