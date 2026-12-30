"use client";

import { Compass, HeartPulse, Mic, Shirt, Briefcase, BookOpenCheck, Scale, Shield, Users } from "lucide-react";
import { useApp } from "@/shared/components/AppContext";

const MODULES = [
  { name: "ShrutiSathi", status: "IMPLEMENTED (MVP)", desc: "Policy-aware examination support, scribe matching, safeguarding, backup promotion & printable Bangla drafts.", icon: Scale, color: "text-emerald-300 border-emerald-400/40 bg-emerald-500/10" },
  { name: "DressAble AI", status: "PLANNED — NOT IMPLEMENTED", desc: "Adaptive clothing discovery, closure detection, seated & one-handed dressing preference support.", icon: Shirt, color: "text-slate-300 border-[var(--color-border)] bg-[var(--color-bg-elevated)]" },
  { name: "MedAssist", status: "PLANNED — NOT IMPLEMENTED", desc: "Accessible medicine label OCR, expiry reading & reminders (strictly no medical advice or dose changes).", icon: HeartPulse, color: "text-slate-300 border-[var(--color-border)] bg-[var(--color-bg-elevated)]" },
  { name: "MoveAble", status: "PLANNED — NOT IMPLEMENTED", desc: "Wheelchair-accessible routing, ramp/lift verification & accessible transport coordination.", icon: Compass, color: "text-slate-300 border-[var(--color-border)] bg-[var(--color-bg-elevated)]" },
  { name: "VoiceBridge", status: "PLANNED — NOT IMPLEMENTED", desc: "Live Bangla captions, AAC symbol cards & speech accessibility tools.", icon: Mic, color: "text-slate-300 border-[var(--color-border)] bg-[var(--color-bg-elevated)]" },
  { name: "LearnAble", status: "PLANNED — NOT IMPLEMENTED", desc: "Accessible audio/OCR document conversion and inclusive learning resources.", icon: BookOpenCheck, color: "text-slate-300 border-[var(--color-border)] bg-[var(--color-bg-elevated)]" },
  { name: "WorkBridge", status: "PLANNED — NOT IMPLEMENTED", desc: "Skills-based accessible employment and workplace accommodation workflows.", icon: Briefcase, color: "text-slate-300 border-[var(--color-border)] bg-[var(--color-bg-elevated)]" },
  { name: "SafeConnect", status: "PLANNED — NOT IMPLEMENTED", desc: "Emergency & trusted-contact support workflows with consent and revocation.", icon: Shield, color: "text-slate-300 border-[var(--color-border)] bg-[var(--color-bg-elevated)]" },
  { name: "CareCircle", status: "PLANNED — NOT IMPLEMENTED", desc: "Caregiver, peer-support and community coordination.", icon: Users, color: "text-slate-300 border-[var(--color-border)] bg-[var(--color-bg-elevated)]" },
];

export default function RoadmapPage() {
  const { lang } = useApp();
  const isBn = lang === "bn";

  return (
    <div className="space-y-8 py-4">
      <div>
        <span className="text-xs font-semibold uppercase tracking-wider text-amber-300">
          ShomotaSetu Ecosystem • Long-Term Vision
        </span>
        <h1 className="mt-1 text-3xl font-bold sm:text-4xl">
          {isBn ? "বাস্তবায়িত MVP ও ভবিষ্যৎ রোডম্যাপ" : "Implemented MVP & Future Roadmap"}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--color-text-secondary)]">
          {isBn
            ? "স্বচ্ছতার জন্য শুধু ShrutiSathi এই হ্যাকারথনে বাস্তবায়িত। বাকি সব মডিউল দীর্ঘমেয়াদী রোডম্যাপ হিসেবে স্পষ্টভাবে চিহ্নিত।"
            : "For strict honesty, only ShrutiSathi is implemented in this competition build. All other modules are clearly labeled as future roadmap."}
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {MODULES.map((m) => {
          const Icon = m.icon;
          const live = m.status.startsWith("IMPLEMENTED");
          return (
            <article key={m.name} className={`glass-card p-6 ${live ? "border-emerald-400/50" : ""}`}>
              <div className="flex items-center justify-between gap-2">
                <span className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${m.color}`}>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                  live ? "bg-emerald-500/20 text-emerald-300" : "bg-white/10 text-[var(--color-text-muted)]"
                }`}>
                  {m.status}
                </span>
              </div>
              <h2 className="mt-4 text-lg font-bold">{m.name}</h2>
              <p className="mt-1.5 text-sm text-[var(--color-text-secondary)]">{m.desc}</p>
            </article>
          );
        })}
      </div>
    </div>
  );
}
