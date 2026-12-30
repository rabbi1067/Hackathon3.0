"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileText,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Users,
  XCircle,
} from "lucide-react";
import { useApp } from "@/shared/components/AppContext";
import { useToast } from "@/components/ToastProvider";
import { DashboardShell } from "@/components/DashboardShell";
import { DashboardSkeleton } from "@/components/Skeleton";
import { apiRequest, ApiClientError } from "@/shared/lib/api";

interface ScribeMatchDto {
  id: string;
  scribeUserId: string;
  scribeName: string;
  slotType: string;
  status: string;
  matchScore: number;
  matchExplanation: string;
  chaperoneName: string;
  safeguardingRequired: boolean;
  safeguardingCleared: boolean;
  authorityDecision: string;
  authorityReason: string;
}

interface ReadinessTaskDto {
  id: string;
  taskKey: string;
  titleBn: string;
  titleEn: string;
  ownerRole: string;
  dueAt: string;
  status: string;
  evidenceNote: string;
}

interface ExamRequestDto {
  id: string;
  examineeName: string;
  examLevel: string;
  examName: string;
  subject: string;
  examStartsAt: string;
  durationMinutes: number;
  extraTimeMinutes: number;
  centreName: string;
  locationArea: string;
  preferredLanguage: string;
  requiredAccommodations: string;
  status: string;
  policyVersion: string;
  policyOutcome: string;
  policyReasonBn: string;
  policyReasonEn: string;
  centreNotified: boolean;
  matches?: ScribeMatchDto[];
  readiness?: ReadinessTaskDto[];
}

interface CandidateDto {
  scribeUserId: string;
  fullName: string;
  academicLevel: string;
  gradeLevel: number;
  institution: string;
  serviceArea: string;
  languages: string;
  availabilitySummary: string;
  verificationStatus: string;
  under18: boolean;
  eligible: boolean;
  policyOutcome: string;
  policyExplanationBn: string;
  policyExplanationEn: string;
  matchScore: number;
  scoreExplanation: string;
}

export default function ExamineePortalPage() {
  const { lang, user, authLoading } = useApp();
  const { pushToast } = useToast();
  const isBn = lang === "bn";

  const [requests, setRequests] = useState<ExamRequestDto[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ExamRequestDto | null>(null);
  const [candidates, setCandidates] = useState<CandidateDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [sosResult, setSosResult] = useState<{ sosUrl: string; publicSummary: string; privacyNote: string } | null>(null);
  const [consentResult, setConsentResult] = useState<{ consentUrl: string; simulatedSmsNotice: string } | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const [form, setForm] = useState({
    examLevel: "SSC",
    examName: "SSC Board Examination 2026 (Demo)",
    subject: "Bangla 1st Paper",
    durationMinutes: 180,
    centreName: "Dhaka Residential Model Centre (Demo)",
    locationArea: "Mirpur, Dhaka",
    preferredLanguage: "Bangla",
    requiredAccommodations: "Large-print question paper, quiet seating",
  });

  const loadList = useCallback(async () => {
    try {
      const list = await apiRequest<ExamRequestDto[]>("/api/v1/examination-requests");
      setRequests(list);
      if (list.length > 0 && !selectedId) setSelectedId(list[0].id);
    } catch (e) {
      pushToast(e instanceof ApiClientError ? e.message : "Could not load requests", "error");
    } finally {
      setLoading(false);
    }
  }, [selectedId, pushToast]);

  const loadDetail = useCallback(async (id: string) => {
    try {
      const [d, c] = await Promise.all([
        apiRequest<ExamRequestDto>(`/api/v1/examination-requests/${id}`),
        apiRequest<CandidateDto[]>(`/api/v1/examination-requests/${id}/eligible-scribes`),
      ]);
      setDetail(d);
      setCandidates(c);
    } catch (e) {
      pushToast(e instanceof ApiClientError ? e.message : "Failed to load request details", "error");
    }
  }, [pushToast]);

  useEffect(() => {
    if (user) void loadList();
    else if (!authLoading) setLoading(false);
  }, [user, authLoading, loadList]);

  useEffect(() => {
    if (user && selectedId) void loadDetail(selectedId);
  }, [user, selectedId, loadDetail]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const futureIso = new Date(Date.now() + 9 * 24 * 60 * 60 * 1000).toISOString();
      const created = await apiRequest<ExamRequestDto>("/api/v1/examination-requests", {
        method: "POST",
        body: JSON.stringify({ ...form, examStartsAt: futureIso }),
      });
      setShowCreate(false);
      pushToast(
        isBn ? "নতুন আবেদন তৈরি হয়েছে ও অতিরিক্ত সময় হিসাব করা হয়েছে।" : "Exam request created with extra-time calculation.",
        "success"
      );
      await loadList();
      setSelectedId(created.id);
    } catch (e) {
      pushToast(e instanceof ApiClientError ? e.message : "Could not create request", "error");
    }
  };

  const handleNominate = async (scribeUserId: string, slotType: "PRIMARY" | "BACKUP") => {
    if (!selectedId) return;
    try {
      await apiRequest(`/api/v1/examination-requests/${selectedId}/matches`, {
        method: "POST",
        body: JSON.stringify({ scribeUserId, slotType }),
      });
      pushToast(`${slotType} scribe nominated successfully.`, "success");
      await loadDetail(selectedId);
    } catch (e) {
      pushToast(e instanceof ApiClientError ? e.message : "Nomination failed", "error");
    }
  };

  const handleWithdraw = async (matchId: string) => {
    if (!selectedId) return;
    try {
      const res = await apiRequest<{ backupPromoted: boolean; promotedScribeName?: string }>(
        `/api/v1/matches/${matchId}/withdraw`,
        { method: "POST", body: JSON.stringify({ reason: "Demo simulation: primary unavailable" }) }
      );
      pushToast(
        res.backupPromoted
          ? isBn
            ? `প্রাইমারি বাতিল — ব্যাকআপ (${res.promotedScribeName}) প্রাইমারি হিসেবে প্রমোট হয়েছে!`
            : `Primary cancelled — backup (${res.promotedScribeName}) promoted to PRIMARY!`
          : "Match withdrawn. Generate an SOS link to find a replacement.",
        res.backupPromoted ? "success" : "warning"
      );
      await loadDetail(selectedId);
    } catch (e) {
      pushToast(e instanceof ApiClientError ? e.message : "Withdraw failed", "error");
    }
  };

  const handleGenerateSos = async () => {
    if (!selectedId) return;
    try {
      const res = await apiRequest<{ sosUrl: string; publicSummary: string; privacyNote: string }>(
        `/api/v1/examination-requests/${selectedId}/sos-link`,
        { method: "POST" }
      );
      setSosResult(res);
      pushToast("Privacy-safe SOS link generated (zero PII exposed).", "success");
    } catch (e) {
      pushToast(e instanceof ApiClientError ? e.message : "Could not generate SOS link", "error");
    }
  };

  const handleConsentLink = async (matchId: string) => {
    try {
      const res = await apiRequest<{ consentUrl: string; simulatedSmsNotice: string }>(
        `/api/v1/matches/${matchId}/consent-link`,
        { method: "POST" }
      );
      setConsentResult(res);
      pushToast("Simulated guardian safeguarding link created.", "info");
    } catch (e) {
      pushToast(e instanceof ApiClientError ? e.message : "Could not generate consent link", "error");
    }
  };

  if (authLoading || loading) {
    return (
      <DashboardShell title={isBn ? "পরীক্ষার্থী ড্যাশবোর্ড" : "Examinee Dashboard"} subtitle="Loading your exam support workspace...">
        <DashboardSkeleton />
      </DashboardShell>
    );
  }

  if (!user) {
    return (
      <DashboardShell title={isBn ? "পরীক্ষার্থী ড্যাশবোর্ড" : "Examinee Dashboard"}>
        <div className="saas-card mx-auto max-w-lg p-8 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-[var(--color-warning)]" />
          <h2 className="mt-4 text-xl font-bold">{isBn ? "লগইন প্রয়োজন" : "Sign in Required"}</h2>
          <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
            {isBn ? "পরীক্ষার্থী ড্যাশবোর্ড দেখতে ডেমো অ্যাকাউন্ট দিয়ে লগইন করুন।" : "Sign in with the Examinee demo account to continue."}
          </p>
          <Link href="/login" className="btn-primary mt-5">
            {isBn ? "ওয়ান-ক্লিক ডেমো লগইন" : "One-Click Demo Login"}
          </Link>
        </div>
      </DashboardShell>
    );
  }

  const assignedScribeIds = new Set(
    (detail?.matches ?? [])
      .filter((m) => m.status !== "WITHDRAWN" && m.status !== "REJECTED")
      .map((m) => m.scribeUserId)
  );
  const completedTasks = (detail?.readiness ?? []).filter((t) => t.status === "COMPLETED").length;
  const totalTasks = (detail?.readiness ?? []).length || 1;
  const readinessPct = Math.round((completedTasks / totalTasks) * 100);

  const readSummaryText = detail
    ? isBn
      ? `${detail.examName}। স্ট্যাটাস ${detail.status}। অতিরিক্ত সময় ${detail.extraTimeMinutes} মিনিট। প্রস্তুতি ${readinessPct} শতাংশ সম্পন্ন।`
      : `${detail.examName}. Status ${detail.status}. Extra time awarded ${detail.extraTimeMinutes} minutes. Readiness progress ${readinessPct} percent complete.`
    : "";

  return (
    <DashboardShell
      title={isBn ? "পরীক্ষার্থী ড্যাশবোর্ড" : "Examinee Dashboard"}
      subtitle={isBn ? "DEMO DATA • নীতিমালা-সচেতন শ্রুতিলিপিকার সমন্বয় ও প্রস্তুতি" : "DEMO DATA • Policy-aware scribe coordination & readiness"}
      readAloudText={readSummaryText}
    >
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {requests.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setSelectedId(r.id)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                selectedId === r.id
                  ? "border-[var(--color-brand-primary)] bg-[var(--color-brand-primary)] text-white"
                  : "border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]"
              }`}
            >
              {r.examLevel} • {r.subject}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setShowCreate(!showCreate)} className="btn-primary text-xs">
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{isBn ? "নতুন আবেদন" : "New Request"}</span>
          </button>
          <button type="button" onClick={() => selectedId && void loadDetail(selectedId)} className="btn-secondary text-xs" aria-label="Refresh dashboard">
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Create Request Drawer */}
      {showCreate && (
        <form onSubmit={handleCreate} className="saas-card grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="req-level" className="mb-1 block text-xs font-semibold">{isBn ? "পরীক্ষার স্তর" : "Exam Level"}</label>
            <select id="req-level" value={form.examLevel} onChange={(e) => setForm({ ...form, examLevel: e.target.value })} className="input-field">
              <option value="SSC">SSC (Annex Max: Class 8)</option>
              <option value="HSC">HSC (Demo Max: Class 10)</option>
              <option value="JSC">JSC (Demo Max: Class 6)</option>
              <option value="UNIVERSITY">UNIVERSITY (Authority Review)</option>
            </select>
          </div>
          <div>
            <label htmlFor="req-name" className="mb-1 block text-xs font-semibold">{isBn ? "পরীক্ষার নাম" : "Exam Name"}</label>
            <input id="req-name" required value={form.examName} onChange={(e) => setForm({ ...form, examName: e.target.value })} className="input-field" />
          </div>
          <div>
            <label htmlFor="req-subject" className="mb-1 block text-xs font-semibold">{isBn ? "বিষয়" : "Subject"}</label>
            <input id="req-subject" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="input-field" />
          </div>
          <div>
            <label htmlFor="req-duration" className="mb-1 block text-xs font-semibold">{isBn ? "সময়কাল (মিনিট)" : "Duration (min)"}</label>
            <input id="req-duration" type="number" min={15} max={360} value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })} className="input-field" />
          </div>
          <div>
            <label htmlFor="req-centre" className="mb-1 block text-xs font-semibold">{isBn ? "পরীক্ষা কেন্দ্র" : "Exam Centre"}</label>
            <input id="req-centre" required value={form.centreName} onChange={(e) => setForm({ ...form, centreName: e.target.value })} className="input-field" />
          </div>
          <div>
            <label htmlFor="req-area" className="mb-1 block text-xs font-semibold">{isBn ? "এলাকা" : "Area"}</label>
            <input id="req-area" required value={form.locationArea} onChange={(e) => setForm({ ...form, locationArea: e.target.value })} className="input-field" />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label htmlFor="req-acc" className="mb-1 block text-xs font-semibold">{isBn ? "প্রয়োজনীয় সহায়তা" : "Required Accommodations"}</label>
            <input id="req-acc" value={form.requiredAccommodations} onChange={(e) => setForm({ ...form, requiredAccommodations: e.target.value })} className="input-field" />
          </div>
          <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
            <button type="submit" className="btn-primary text-xs">{isBn ? "আবেদন সংরক্ষণ করুন" : "Submit Request"}</button>
            <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary text-xs">{isBn ? "বাতিল" : "Cancel"}</button>
          </div>
        </form>
      )}

      {!detail && requests.length > 0 && <DashboardSkeleton />}
      {detail && (
        <>
          {/* Bento-Grid Top KPIs */}
          <section className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Request KPI summary">
            <div className="saas-card p-5">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                <span>{isBn ? "আবেদনের অবস্থা" : "Request Status"}</span>
                <ShieldCheck className="h-4 w-4 text-[var(--color-brand-primary)]" aria-hidden="true" />
              </div>
              <div className="mt-2.5 text-lg font-bold text-[var(--color-text-primary)]">{detail.status.replace("_", " ")}</div>
              <div className="mt-1 text-xs text-[var(--color-text-muted)]">Policy {detail.policyVersion}</div>
            </div>

            <div className="saas-card p-5">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                <span>{isBn ? "অতিরিক্ত সময়" : "Extra Time"}</span>
                <Clock className="h-4 w-4 text-[var(--color-brand-accent)]" aria-hidden="true" />
              </div>
              <div className="mt-2.5 text-2xl font-bold text-[var(--color-brand-primary)]">+{detail.extraTimeMinutes}m</div>
              <div className="mt-1 text-xs text-[var(--color-text-muted)]">{detail.durationMinutes}m → {detail.durationMinutes + detail.extraTimeMinutes}m</div>
            </div>

            <div className="saas-card p-5">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                <span>{isBn ? "প্রস্তুতি অগ্রগতি" : "Readiness"}</span>
                <CalendarClock className="h-4 w-4 text-[var(--color-success)]" aria-hidden="true" />
              </div>
              <div className="mt-2.5 text-2xl font-bold text-[var(--color-text-primary)]">{readinessPct}%</div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--color-bg-elevated)]">
                <div className="h-full rounded-full bg-[var(--color-success)] transition-all" style={{ width: `${readinessPct}%` }} />
              </div>
            </div>

            <div className="saas-card p-5">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                <span>{isBn ? "মনোনীত স্রাইব" : "Assigned Scribes"}</span>
                <Users className="h-4 w-4 text-[var(--color-brand-secondary)]" aria-hidden="true" />
              </div>
              <div className="mt-2.5 text-2xl font-bold text-[var(--color-text-primary)]">{assignedScribeIds.size} / 2</div>
              <div className="mt-1 text-xs text-[var(--color-text-muted)]">{isBn ? "প্রাইমারি + ব্যাকআপ" : "Primary + Backup slots"}</div>
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Main Column */}
            <div className="space-y-6 lg:col-span-8">
              {/* Active Request Header Card */}
              <section className="saas-card p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold">{detail.examName}</h2>
                    <p className="mt-0.5 text-sm text-[var(--color-text-secondary)]">
                      {detail.subject} • {detail.centreName} ({detail.locationArea})
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link href={`/print/${detail.id}`} className="btn-primary text-xs">
                      <FileText className="h-4 w-4" aria-hidden="true" />
                      <span>{isBn ? "বাংলা খসড়া আবেদন" : "Printable Draft"}</span>
                    </Link>
                    <button type="button" onClick={() => void handleGenerateSos()} className="btn-secondary text-xs">
                      <ShieldAlert className="h-4 w-4 text-[var(--color-warning)]" aria-hidden="true" />
                      <span>{isBn ? "SOS লিংক তৈরি" : "Generate SOS"}</span>
                    </button>
                  </div>
                </div>
                <p className="mt-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-3 text-xs text-[var(--color-text-secondary)]">
                  {isBn ? detail.policyReasonBn : detail.policyReasonEn}
                </p>

                {sosResult && (
                  <div className="mt-4 rounded-xl border border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] p-4 text-xs">
                    <div className="font-bold text-[var(--color-warning)]">Privacy-Safe Public SOS Link (Zero PII)</div>
                    <p className="mt-1 text-[var(--color-text-primary)]">{sosResult.publicSummary}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <Link href={sosResult.sosUrl.replace(/^https?:\/\/[^/]+/, "")} className="font-bold text-[var(--color-brand-primary)] underline">
                        Open Public SOS Page →
                      </Link>
                      <span className="text-[var(--color-text-muted)]">• {sosResult.privacyNote}</span>
                    </div>
                  </div>
                )}
              </section>

              {/* Assigned Primary & Backup */}
              <section className="saas-card p-6">
                <h2 className="text-lg font-bold">{isBn ? "মনোনীত প্রাইমারি ও ব্যাকআপ শ্রুতিলিপিকার" : "Nominated Primary & Backup Scribes"}</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {(detail.matches ?? []).map((m) => (
                    <div key={m.id} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`status-badge ${m.slotType === "PRIMARY" ? "status-success" : "status-warning"}`}>
                          {m.slotType}
                        </span>
                        <span className="text-xs font-semibold text-[var(--color-text-muted)]">{m.status}</span>
                      </div>
                      <div className="mt-2 font-bold text-[var(--color-text-primary)]">{m.scribeName}</div>
                      <p className="mt-1 text-xs text-[var(--color-text-secondary)]">{m.matchExplanation}</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <span className={`status-badge ${m.safeguardingCleared ? "status-success" : "status-warning"}`}>
                          {m.safeguardingCleared ? "Safeguarding Cleared" : "Consent Pending"}
                        </span>
                        <span className="status-badge border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-text-secondary)]">
                          Authority: {m.authorityDecision}
                        </span>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {m.safeguardingRequired && !m.safeguardingCleared && m.status !== "WITHDRAWN" && (
                          <button type="button" onClick={() => void handleConsentLink(m.id)} className="btn-secondary px-3 py-1 text-xs">
                            Guardian Consent Link
                          </button>
                        )}
                        {m.status !== "WITHDRAWN" && m.status !== "REJECTED" && (
                          <button
                            type="button"
                            onClick={() => void handleWithdraw(m.id)}
                            className="rounded-lg border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] px-3 py-1 text-xs font-semibold text-[var(--color-danger)] hover:opacity-90"
                          >
                            {m.slotType === "PRIMARY" ? "Simulate Primary Cancel" : "Withdraw"}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                {consentResult && (
                  <div className="mt-4 rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] p-3.5 text-xs">
                    <div className="font-bold text-[var(--color-brand-primary)]">Guardian Consent Link (Simulated SMS)</div>
                    <p className="mt-1 text-[var(--color-text-secondary)]">{consentResult.simulatedSmsNotice}</p>
                    <Link href={consentResult.consentUrl.replace(/^https?:\/\/[^/]+/, "")} className="mt-1.5 inline-block font-bold text-[var(--color-brand-primary)] underline">
                      Open Consent Page →
                    </Link>
                  </div>
                )}
              </section>

              {/* Explainable Scribe Match Cards with Soft Score Progress Bars */}
              <section className="saas-card p-6">
                <h2 className="text-lg font-bold">{isBn ? "ব্যাখ্যাযোগ্য প্রার্থী তালিকা" : "Explainable Scribe Match Pool"}</h2>
                <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                  {isBn
                    ? "হার্ড ফিল্টার (পলিসি যোগ্যতা, ভেরিফিকেশন ও কনফ্লিক্ট) আগে চেক করা হয়।"
                    : "Hard policy filters run first; soft scores rank eligible candidates."}
                </p>

                <div className="mt-4 space-y-3">
                  {candidates.map((c) => {
                    const isAssignedHere = assignedScribeIds.has(c.scribeUserId);
                    const policyRejected = c.policyOutcome === "REJECTED";
                    return (
                      <div
                        key={c.scribeUserId}
                        className={`rounded-xl border p-4 ${
                          policyRejected
                            ? "border-[var(--color-danger-border)] bg-[var(--color-danger-bg)]/40"
                            : isAssignedHere
                              ? "border-[var(--color-success-border)] bg-[var(--color-success-bg)]/40"
                              : "border-[var(--color-border)] bg-[var(--color-surface)]"
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2 font-bold">
                              {policyRejected ? (
                                <XCircle className="h-4 w-4 text-[var(--color-danger)]" />
                              ) : (
                                <CheckCircle2 className="h-4 w-4 text-[var(--color-success)]" />
                              )}
                              <span>{c.fullName}</span>
                            </div>
                            <div className="text-xs text-[var(--color-text-muted)]">
                              {c.institution} • Class {c.gradeLevel} • {c.serviceArea}
                            </div>
                          </div>

                          {isAssignedHere ? (
                            <span className="status-badge status-success">
                              <CheckCircle2 className="h-3 w-3" /> ALREADY ASSIGNED
                            </span>
                          ) : policyRejected ? (
                            <span className="status-badge status-danger">
                              <XCircle className="h-3 w-3" /> POLICY REJECTED
                            </span>
                          ) : c.eligible ? (
                            <span className="status-badge status-success">
                              Score: {c.matchScore}/100
                            </span>
                          ) : (
                            <span className="status-badge status-warning">
                              <AlertTriangle className="h-3 w-3" /> CONFLICT
                            </span>
                          )}
                        </div>

                        {/* Visual Hard Filter Checks */}
                        <div className="mt-2.5 flex flex-wrap gap-2 text-[11px] font-semibold">
                          <span className={policyRejected ? "text-[var(--color-danger)]" : "text-[var(--color-success)]"}>
                            {policyRejected ? "✕ Policy Grade Failed" : "✓ Policy Verified"}
                          </span>
                          <span className={isAssignedHere ? "text-[var(--color-brand-primary)]" : c.eligible ? "text-[var(--color-success)]" : "text-[var(--color-warning)]"}>
                            {isAssignedHere ? "✓ Reserved for This Exam" : c.eligible ? "✓ No Schedule Conflict" : "⚠ Slot Conflict"}
                          </span>
                        </div>

                        {/* Soft Score Progress Bar */}
                        {c.eligible && !isAssignedHere && (
                          <div className="mt-2.5">
                            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--color-bg-elevated)]">
                              <div className="h-full rounded-full bg-[var(--color-brand-primary)]" style={{ width: `${c.matchScore}%` }} />
                            </div>
                          </div>
                        )}

                        <p className="mt-2 text-xs text-[var(--color-text-secondary)]">
                          {isBn ? c.policyExplanationBn : c.policyExplanationEn}
                        </p>

                        {c.eligible && !isAssignedHere && (
                          <div className="mt-3 flex flex-wrap gap-2">
                            <button type="button" onClick={() => void handleNominate(c.scribeUserId, "PRIMARY")} className="btn-primary px-3 py-1 text-xs">
                              Nominate Primary
                            </button>
                            <button type="button" onClick={() => void handleNominate(c.scribeUserId, "BACKUP")} className="btn-secondary px-3 py-1 text-xs">
                              Nominate Backup
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* Right Sidebar: Visual 7-Day Readiness Stepper */}
            <aside className="lg:col-span-4">
              <section className="saas-card sticky top-20 p-6">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-base font-bold">
                    <CalendarClock className="h-5 w-5 text-[var(--color-brand-accent)]" />
                    <span>{isBn ? "৭-দিনের প্রস্তুতি স্টেপার" : "7-Day Readiness Stepper"}</span>
                  </h2>
                  <span className="status-badge status-success">{readinessPct}%</span>
                </div>
                <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                  {isBn ? "অভ্যন্তরীণ প্রস্তুতি লক্ষ্যমাত্রা (আইনি সনদ নয়)।" : "Internal readiness target (not a legal certificate)."}
                </p>

                <ol className="mt-5 space-y-3 border-l-2 border-[var(--color-border)] pl-4">
                  {(detail.readiness ?? []).map((t) => (
                    <li key={t.id} className="relative">
                      <span
                        className={`absolute -left-[22px] top-1 h-3 w-3 rounded-full border-2 border-[var(--color-surface)] ${
                          t.status === "COMPLETED"
                            ? "bg-[var(--color-success)]"
                            : t.status === "OVERDUE"
                              ? "bg-[var(--color-danger)]"
                              : t.status === "AT_RISK"
                                ? "bg-[var(--color-warning)]"
                                : "bg-[var(--color-border-strong)]"
                        }`}
                      />
                      <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-bold">{isBn ? t.titleBn : t.titleEn}</span>
                          <span className={`status-badge text-[9px] ${
                            t.status === "COMPLETED"
                              ? "status-success"
                              : t.status === "OVERDUE"
                                ? "status-danger"
                                : t.status === "AT_RISK"
                                  ? "status-warning"
                                  : "border-[var(--color-border)] text-[var(--color-text-muted)]"
                          }`}>
                            {t.status}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[10px] text-[var(--color-text-muted)]">
                          {t.ownerRole}{t.evidenceNote ? ` • ${t.evidenceNote}` : ""}
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            </aside>
          </div>
        </>
      )}
    </DashboardShell>
  );
}
