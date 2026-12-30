"use client";

import { useState } from "react";
import { BookOpenCheck, Briefcase, CheckCircle2, Compass, HeartPulse, Mic, Scale, Search, Shield, Shirt, Users } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";

type Phase = "ALL" | "LIVE" | "NEXT" | "LATER";

const MODULES = [
  { name: "ShrutiSathi", phase: "LIVE" as const, tag: "Live MVP", desc: "Policy-aware scribe matching, safeguarding, backup promotion, audit log & Bangla draft generation.", icon: Scale },
  { name: "VoiceBridge", phase: "NEXT" as const, tag: "Phase 2", desc: "Live Bangla captions, AAC symbol cards & speech accessibility tools.", icon: Mic },
  { name: "LearnAble", phase: "NEXT" as const, tag: "Phase 2", desc: "Accessible audio/OCR document conversion and inclusive learning resources.", icon: BookOpenCheck },
  { name: "MoveAble", phase: "NEXT" as const, tag: "Phase 2", desc: "Wheelchair-accessible routing, ramp/lift verification & accessible transport.", icon: Compass },
  { name: "DressAble AI", phase: "LATER" as const, tag: "Phase 3", desc: "Adaptive clothing discovery, closure detection & seated dressing preferences.", icon: Shirt },
  { name: "MedAssist", phase: "LATER" as const, tag: "Phase 3", desc: "Accessible medicine label OCR, expiry reading & reminders (no medical advice).", icon: HeartPulse },
  { name: "WorkBridge", phase: "LATER" as const, tag: "Phase 3", desc: "Skills-based accessible employment and workplace accommodation workflows.", icon: Briefcase },
  { name: "SafeConnect", phase: "LATER" as const, tag: "Phase 3", desc: "Emergency & trusted-contact support workflows with consent and revocation.", icon: Shield },
  { name: "CareCircle", phase: "LATER" as const, tag: "Phase 3", desc: "Caregiver, peer-support and community coordination.", icon: Users },
];

export default function RoadmapPage() {
  const [phase, setPhase] = useState<Phase>("ALL");
  const [q, setQ] = useState("");

  const filtered = MODULES.filter((m) => {
    const okP = phase === "ALL" || m.phase === phase;
    const okQ = !q.trim() || m.name.toLowerCase().includes(q.toLowerCase()) || m.desc.toLowerCase().includes(q.toLowerCase());
    return okP && okQ;
  });

  return (
    <DashboardShell title="Roadmap" subtitle="Only ShrutiSathi is live in this build. Other modules are planned phases.">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[var(--color-text-muted)]" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search modules..." className="input-field pl-10 text-sm" />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {([
              { id: "ALL", label: "All", count: MODULES.length },
              { id: "LIVE", label: "Live MVP", count: MODULES.filter((m) => m.phase === "LIVE").length },
              { id: "NEXT", label: "Phase 2", count: MODULES.filter((m) => m.phase === "NEXT").length },
              { id: "LATER", label: "Phase 3", count: MODULES.filter((m) => m.phase === "LATER").length },
            ] as const).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPhase(p.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  phase === p.id
                    ? "bg-[var(--color-brand-primary)] text-[var(--color-brand-primary-text)]"
                    : "border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-text-secondary)]"
                }`}
              >
                {p.label} <span className="ml-1 opacity-75">{p.count}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((m) => {
            const Icon = m.icon;
            const live = m.phase === "LIVE";
            return (
              <article key={m.name} className={`saas-card flex flex-col p-5 ${live ? "border-[var(--color-success)]" : ""}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${live ? "bg-[var(--color-success-bg)] text-[var(--color-success)]" : "bg-[var(--color-bg-elevated)] text-[var(--color-text-muted)]"}`}>
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className={`status-badge ${live ? "status-success" : "status-warning"} text-[10px]`}>
                    {live && <CheckCircle2 className="mr-1 h-3 w-3" />}
                    {m.tag}
                  </span>
                </div>
                <h2 className="mt-4 text-base font-bold">{m.name}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--color-text-secondary)]">{m.desc}</p>
              </article>
            );
          })}
        </div>
      </div>
    </DashboardShell>
  );
}
