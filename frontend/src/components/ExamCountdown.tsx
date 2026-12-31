"use client";

import { useEffect, useState } from "react";
import { CalendarClock } from "lucide-react";

/**
 * Live days/hours-left badge for an exam start time.
 * Purely derived from the real examStartsAt value — no invented data.
 * Updates once a minute; screen readers get a calm static label.
 */
export function ExamCountdown({ startsAt, isBn }: { startsAt: string; isBn: boolean }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const target = new Date(startsAt).getTime();
  if (!Number.isFinite(target)) return null;

  const diffMs = target - now;
  const num = (n: number) =>
    new Intl.NumberFormat(isBn ? "bn-BD" : "en-GB").format(n);

  let label: string;
  let tone = "border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-text-primary)]";
  if (diffMs <= 0) {
    label = isBn ? "পরীক্ষার সময় শুরু হয়ে গেছে" : "Exam time has started";
    tone = "border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] text-[var(--color-text-primary)]";
  } else {
    const totalMinutes = Math.floor(diffMs / 60_000);
    const days = Math.floor(totalMinutes / (60 * 24));
    const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
    const minutes = totalMinutes % 60;
    if (days >= 2) {
      label = isBn ? `পরীক্ষার আর ${num(days)} দিন বাকি` : `${num(days)} days to the exam`;
    } else if (days === 1) {
      label = isBn
        ? `পরীক্ষা আগামীকাল — আর ${num(24 + hours)} ঘণ্টা`
        : `Exam tomorrow — ${num(24 + hours)} hours to go`;
      tone = "border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] text-[var(--color-text-primary)]";
    } else if (hours >= 1) {
      label = isBn ? `পরীক্ষার আর ${num(hours)} ঘণ্টা ${num(minutes)} মিনিট` : `${num(hours)}h ${num(minutes)}m to the exam`;
      tone = "border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] text-[var(--color-text-primary)]";
    } else {
      label = isBn ? `পরীক্ষার আর ${num(minutes)} মিনিট` : `${num(minutes)} minutes to the exam`;
      tone = "border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] text-[var(--color-text-primary)]";
    }
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${tone}`}
      aria-label={label}
    >
      <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
      <span aria-hidden="true">{label}</span>
    </span>
  );
}
