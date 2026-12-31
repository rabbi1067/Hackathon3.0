"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Trash2, X } from "lucide-react";
import { useFocusTrap } from "@/shared/lib/useFocusTrap";

interface ConfirmDeleteModalProps {
  open: boolean;
  isBn?: boolean;
  title: string;
  itemLabel: string;
  onCancel: () => void;
  onConfirm: () => Promise<void> | void;
}

export function ConfirmDeleteModal({
  open,
  isBn = false,
  title,
  itemLabel,
  onCancel,
  onConfirm,
}: ConfirmDeleteModalProps) {
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const trapRef = useFocusTrap<HTMLDivElement>(open, onCancel);

  useEffect(() => {
    if (open) setTyped("");
  }, [open, itemLabel]);

  if (!open) return null;

  const normalized = typed.trim().toLowerCase();
  const matches = normalized === "delete" || typed.trim() === "ডিলিট";

  const handleConfirm = async () => {
    if (!matches || busy) return;
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-delete-title"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
    >
      <div ref={trapRef} tabIndex={-1} className="saas-card w-full max-w-md space-y-4 p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--color-danger-bg)] text-[var(--color-danger)]">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="confirm-delete-title" className="text-base font-bold text-[var(--color-text-primary)]">
                {title}
              </h2>
              <p className="text-xs text-[var(--color-text-muted)]">{itemLabel}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label={isBn ? "বন্ধ করুন" : "Close"}
            className="rounded-lg p-1.5 text-[var(--color-text-muted)] hover:bg-[var(--color-bg-elevated)] hover:text-[var(--color-text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="rounded-xl border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] p-3 text-xs text-[var(--color-danger)]">
          {isBn
            ? "নিশ্চিত করতে নিচের ঘরে ডিলিট অথবা DELETE লিখুন। এটি সব জায়গা থেকে মুছে যাবে।"
            : "To confirm, type DELETE (or ডিলিট) below. This removes the item everywhere."}
        </p>

        <label className="block text-xs font-semibold">
          {isBn ? "নিশ্চিতকরণ টেক্সট" : "Confirmation text"}
          <input
            autoFocus
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && matches) {
                e.preventDefault();
                void handleConfirm();
              }
            }}
            placeholder={isBn ? "ডিলিট বা DELETE লিখুন" : "Type DELETE"}
            className="input-field mt-1.5"
          />
        </label>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button type="button" onClick={onCancel} disabled={busy} className="btn-secondary px-4 py-2 text-xs">
            {isBn ? "বাতিল" : "Cancel"}
          </button>
          <button
            type="button"
            disabled={!matches || busy}
            onClick={() => void handleConfirm()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-danger-border)] bg-[var(--color-danger)] px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{busy ? "…" : isBn ? "ডিলিট নিশ্চিত করুন" : "Confirm Delete"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
