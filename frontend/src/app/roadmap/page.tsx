"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  BookOpenCheck,
  Briefcase,
  CheckCircle2,
  Compass,
  HeartPulse,
  Mic,
  Scale,
  Search,
  Shield,
  Shirt,
  Users,
  Volume2,
  X,
} from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { useToast } from "@/components/ToastProvider";
import { useFocusTrap } from "@/shared/lib/useFocusTrap";

type Phase = "ALL" | "LIVE" | "NEXT" | "LATER";

interface RoadmapModule {
  id: string;
  name: string;
  phase: "LIVE" | "NEXT" | "LATER";
  tag: string;
  desc: string;
  icon: typeof Scale;
  href?: string;
  sampleText: string;
  capabilities: string[];
}

const MODULES: RoadmapModule[] = [
  {
    id: "shrutisathi",
    name: "ShrutiSathi",
    phase: "LIVE",
    tag: "Live MVP",
    desc: "Policy-aware scribe matching, safeguarding, backup promotion, audit log & Bangla draft generation.",
    icon: Scale,
    href: "/examinee",
    sampleText: "SSC policy verified. Primary and backup scribe workflow active.",
    capabilities: ["Policy 2025 engine", "Primary & backup swap", "RBAC audit log", "Printable Bangla draft"],
  },
  {
    id: "voicebridge",
    name: "VoiceBridge",
    phase: "NEXT",
    tag: "Preview",
    desc: "Live Bangla/English speech playback, AAC symbol cards & speech accessibility tools.",
    icon: Mic,
    sampleText: "Welcome to VoiceBridge. Tap Speak to test browser speech output.",
    capabilities: ["Web Speech TTS preview", "Quick AAC phrases", "Caption contrast support"],
  },
  {
    id: "learnable",
    name: "LearnAble",
    phase: "NEXT",
    tag: "Preview",
    desc: "Accessible audio/OCR document conversion and inclusive learning resources.",
    icon: BookOpenCheck,
    sampleText: "Readable study summary with high contrast and scalable typography.",
    capabilities: ["Document text simplifier", "Large-print mode", "Screen-reader structure"],
  },
  {
    id: "moveable",
    name: "MoveAble",
    phase: "NEXT",
    tag: "Preview",
    desc: "Wheelchair-accessible routing, ramp/lift verification & accessible transport.",
    icon: Compass,
    sampleText: "Step-free ramp entrance verified at Dhaka demo exam centre gate.",
    capabilities: ["Ramp & lift checklist", "Transit assistance notes", "Safe route planning"],
  },
  {
    id: "dressable",
    name: "DressAble AI",
    phase: "LATER",
    tag: "Preview",
    desc: "Adaptive clothing discovery, closure detection & seated dressing preferences.",
    icon: Shirt,
    sampleText: "Front-opening cotton shirt with magnetic buttons recommended.",
    capabilities: ["Closure type filter", "One-handed dressing tags", "Color description"],
  },
  {
    id: "medassist",
    name: "MedAssist",
    phase: "LATER",
    tag: "Preview",
    desc: "Accessible medicine label OCR, expiry reading & reminders (no medical advice).",
    icon: HeartPulse,
    sampleText: "Label check reminder only. Always follow your doctor's instructions.",
    capabilities: ["Expiry reminder list", "Large label readout", "Safety disclaimer"],
  },
  {
    id: "workbridge",
    name: "WorkBridge",
    phase: "LATER",
    tag: "Preview",
    desc: "Skills-based accessible employment and workplace accommodation workflows.",
    icon: Briefcase,
    sampleText: "Remote-friendly software QA role with screen-reader tooling support.",
    capabilities: ["Accommodation tags", "Inclusive job filters", "Skill portfolio"],
  },
  {
    id: "safeconnect",
    name: "SafeConnect",
    phase: "LATER",
    tag: "Preview",
    desc: "Emergency & trusted-contact support workflows with consent and revocation.",
    icon: Shield,
    sampleText: "Privacy-safe SOS shares only zone & exam level with zero personal data.",
    capabilities: ["One-tap SOS link", "Consent expiry", "Revocation log"],
  },
  {
    id: "carecircle",
    name: "CareCircle",
    phase: "LATER",
    tag: "Preview",
    desc: "Caregiver, peer-support and community coordination.",
    icon: Users,
    sampleText: "Guardian and volunteer coordination with time-limited permissions.",
    capabilities: ["Trusted contacts", "Practice check-ins", "Support notes"],
  },
];

export default function RoadmapPage() {
  const { pushToast } = useToast();
  const [phase, setPhase] = useState<Phase>("ALL");
  const [q, setQ] = useState("");
  const [preview, setPreview] = useState<RoadmapModule | null>(null);
  const previewTrap = useFocusTrap<HTMLDivElement>(!!preview, () => setPreview(null));
  const [ttsInput, setTtsInput] = useState("Hello, I need writing support for my upcoming exam.");

  const filtered = MODULES.filter((m) => {
    const okP = phase === "ALL" || m.phase === phase;
    const okQ = !q.trim() || m.name.toLowerCase().includes(q.toLowerCase()) || m.desc.toLowerCase().includes(q.toLowerCase());
    return okP && okQ;
  });

  const speakPreview = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      pushToast("Browser speech not available.", "warning");
      return;
    }
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
    pushToast("Speaking preview…", "info");
  };

  return (
    <DashboardShell title="Roadmap" subtitle="ShrutiSathi is live. Other modules offer interactive prototype previews.">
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
              <article key={m.id} className={`saas-card flex flex-col justify-between p-5 ${live ? "border-[var(--color-success)]" : ""}`}>
                <div>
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
                </div>

                <div className="mt-4 pt-3 border-t border-[var(--color-border)]">
                  {m.href ? (
                    <Link href={m.href} className="btn-primary w-full py-2 text-xs">
                      <span>Open Live Module</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  ) : (
                    <button type="button" onClick={() => setPreview(m)} className="btn-secondary w-full py-2 text-xs">
                      <span>Try Interactive Preview</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Interactive Prototype Preview Modal */}
      {preview && (
        <div role="dialog" aria-modal="true" aria-label={preview.name} className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div ref={previewTrap} tabIndex={-1} className="saas-card w-full max-w-md space-y-4 p-6">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="status-badge status-warning text-[10px]">Prototype Preview</span>
                <h2 className="mt-2 text-lg font-bold">{preview.name}</h2>
              </div>
              <button type="button" onClick={() => setPreview(null)} className="btn-secondary p-1.5" aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-[var(--color-text-secondary)]">{preview.desc}</p>
            <ul className="space-y-1.5 text-xs">
              {preview.capabilities.map((c) => (
                <li key={c} className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--color-success)]" />
                  <span>{c}</span>
                </li>
              ))}
            </ul>
            {preview.id === "voicebridge" ? (
              <div className="space-y-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-3">
                <input value={ttsInput} onChange={(e) => setTtsInput(e.target.value)} className="input-field text-xs" />
                <button type="button" onClick={() => speakPreview(ttsInput)} className="btn-primary w-full py-1.5 text-xs">
                  <Volume2 className="h-3.5 w-3.5" /> Speak Phrase
                </button>
              </div>
            ) : (
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-3 text-xs">
                <div className="font-semibold text-[var(--color-text-primary)]">Sample output:</div>
                <p className="mt-1 text-[var(--color-text-secondary)]">{preview.sampleText}</p>
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => speakPreview(preview.sampleText)} className="btn-secondary text-xs">
                <Volume2 className="h-3.5 w-3.5" /> Listen
              </button>
              <button type="button" onClick={() => setPreview(null)} className="btn-primary text-xs">Done</button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
