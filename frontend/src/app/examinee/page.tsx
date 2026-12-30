"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  FileText,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Users,
  XCircle,
} from "lucide-react";
import { useApp } from "@/shared/components/AppContext";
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
  const { lang, user, authLoading, announce } = useApp();
  const isBn = lang === "bn";

  const [requests, setRequests] = useState<ExamRequestDto[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ExamRequestDto | null>(null);
  const [candidates, setCandidates] = useState<CandidateDto[]>([]);
  const [sosResult, setSosResult] = useState<{ sosUrl: string; publicSummary: string; privacyNote: string } | null>(null);
  const [consentResult, setConsentResult] = useState<{ consentUrl: string; simulatedSmsNotice: string } | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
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
      setError(e instanceof ApiClientError ? e.message : "Could not load requests");
    }
  }, [selectedId]);

  const loadDetail = useCallback(async (id: string) => {
    try {
      const [d, c] = await Promise.all([
        apiRequest<ExamRequestDto>(`/api/v1/examination-requests/${id}`),
        apiRequest<CandidateDto[]>(`/api/v1/examination-requests/${id}/eligible-scribes`),
      ]);
      setDetail(d);
      setCandidates(c);
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Failed to load request details");
    }
  }, []);

  useEffect(() => {
    if (user) void loadList();
  }, [user, loadList]);

  useEffect(() => {
    if (user && selectedId) void loadDetail(selectedId);
  }, [user, selectedId, loadDetail]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    try {
      const futureIso = new Date(Date.now() + 9 * 24 * 60 * 60 * 1000).toISOString();
      const created = await apiRequest<ExamRequestDto>("/api/v1/examination-requests", {
        method: "POST",
        body: JSON.stringify({ ...form, examStartsAt: futureIso }),
      });
      setShowCreate(false);
      setFeedback(isBn ? "পরীক্ষার আবেদন তৈরি হয়েছে এবং পলিসি অনুযায়ী অতিরিক্ত সময় হিসাব করা হয়েছে।" : "Exam request created with policy extra-time calculation.");
      announce("Exam request created");
      await loadList();
      setSelectedId(created.id);
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Could not create request");
    }
  };

  const handleNominate = async (scribeUserId: string, slotType: "PRIMARY" | "BACKUP") => {
    if (!selectedId) return;
    setError(null);
    setFeedback(null);
    try {
      await apiRequest(`/api/v1/examination-requests/${selectedId}/matches`, {
        method: "POST",
        body: JSON.stringify({ scribeUserId, slotType }),
      });
      setFeedback(`${slotType} scribe nominated.`);
      announce(`${slotType} scribe nominated`);
      await loadDetail(selectedId);
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Nomination failed");
    }
  };

  const handleWithdraw = async (matchId: string) => {
    if (!selectedId) return;
    setError(null);
    setFeedback(null);
    try {
      const res = await apiRequest<{ backupPromoted: boolean; promotedScribeName?: string }>(
        `/api/v1/matches/${matchId}/withdraw`,
        { method: "POST", body: JSON.stringify({ reason: "Demo simulation: primary unavailable" }) }
      );
      setFeedback(
        res.backupPromoted
          ? isBn
            ? `প্রাইমারি প্রত্যাহারের পর ব্যাকআপ (${res.promotedScribeName}) অ্যাটমিকভাবে প্রাইমারি হিসেবে প্রমোট হয়েছে!`
            : `Primary withdrew — backup (${res.promotedScribeName}) atomically promoted to PRIMARY!`
          : isBn
            ? "ম্যাচ প্রত্যাহার করা হয়েছে। কোনো ব্যাকআপ না থাকায় SOS লিংক তৈরি করুন।"
            : "Match withdrawn. No backup available — generate an SOS link."
      );
      await loadDetail(selectedId);
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Withdraw failed");
    }
  };

  const handleGenerateSos = async () => {
    if (!selectedId) return;
    setError(null);
    try {
      const res = await apiRequest<{ sosUrl: string; publicSummary: string; privacyNote: string }>(
        `/api/v1/examination-requests/${selectedId}/sos-link`,
        { method: "POST" }
      );
      setSosResult(res);
      announce("Privacy-safe SOS link generated");
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Could not generate SOS link");
    }
  };

  const handleConsentLink = async (matchId: string) => {
    setError(null);
    try {
      const res = await apiRequest<{ consentUrl: string; simulatedSmsNotice: string }>(
        `/api/v1/matches/${matchId}/consent-link`,
        { method: "POST" }
      );
      setConsentResult(res);
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Could not generate consent link");
    }
  };

  if (authLoading) return <div className="py-12 text-center text-sm text-[var(--color-text-muted)]">Loading session...</div>;

  if (!user) {
    return (
      <div className="glass-card mx-auto max-w-lg p-8 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-amber-300" />
        <h1 className="mt-4 text-2xl font-bold">{isBn ? "লগইন প্রয়োজন" : "Sign in Required"}</h1>
        <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
          {isBn ? "পরীক্ষার্থী পোর্টাল ব্যবহার করতে ডেমো অ্যাকাউন্ট দিয়ে লগইন করুন।" : "Please sign in with the Examinee demo account to access this portal."}
        </p>
        <Link href="/login" className="btn-primary mt-5">
          {isBn ? "লগইন পেজে যান" : "Go to Demo Login"}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-teal-300">
            {isBn ? "পরীক্ষার্থী পোর্টাল • DEMO DATA" : "Examinee Portal • DEMO DATA"}
          </span>
          <h1 className="text-3xl font-bold">{isBn ? "আমার পরীক্ষার সহায়তা আবেদন" : "My Examination Support Requests"}</h1>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setShowCreate(!showCreate)} className="btn-primary">
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{isBn ? "নতুন আবেদন" : "New Request"}</span>
          </button>
          <button type="button" onClick={() => selectedId && void loadDetail(selectedId)} className="btn-secondary" aria-label="Refresh">
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {feedback && (
        <div role="status" className="rounded-xl border border-emerald-400/40 bg-emerald-500/10 p-3.5 text-sm text-emerald-200">
          {feedback}
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-xl border border-red-400/40 bg-red-500/10 p-3.5 text-sm text-red-200">
          {error}
        </div>
      )}

      {/* Create Request Form */}
      {showCreate && (
        <form onSubmit={handleCreate} className="glass-card grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="req-level" className="mb-1 block text-xs font-semibold">{isBn ? "পরীক্ষার স্তর" : "Exam Level"}</label>
            <select id="req-level" value={form.examLevel} onChange={(e) => setForm({ ...form, examLevel: e.target.value })} className="input-field">
              <option value="SSC">SSC</option>
              <option value="HSC">HSC</option>
              <option value="JSC">JSC</option>
              <option value="UNIVERSITY">UNIVERSITY</option>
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
            <label htmlFor="req-duration" className="mb-1 block text-xs font-semibold">{isBn ? "সময়কাল (মিনিট)" : "Duration (minutes)"}</label>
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
            <button type="submit" className="btn-primary">{isBn ? "আবেদন সংরক্ষণ করুন" : "Submit Request"}</button>
            <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary">{isBn ? "বাতিল" : "Cancel"}</button>
          </div>
        </form>
      )}

      {/* Request selector */}
      <div className="flex flex-wrap gap-2">
        {requests.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => setSelectedId(r.id)}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${
              selectedId === r.id
                ? "border-teal-400 bg-teal-500/20 text-teal-200"
                : "border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:border-teal-400/40"
            }`}
          >
            {r.examLevel} • {r.subject} ({r.status})
          </button>
        ))}
      </div>

      {detail && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left 8 cols: summary + nominations + candidates */}
          <div className="space-y-6 lg:col-span-8">
            <section className="glass-card p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="rounded-full bg-teal-500/15 px-2.5 py-0.5 text-xs font-semibold text-teal-300">
                    Policy {detail.policyVersion}
                  </span>
                  <h2 className="mt-2 text-2xl font-bold">{detail.examName}</h2>
                  <p className="text-sm text-[var(--color-text-secondary)]">
                    {detail.subject} • {detail.centreName} ({detail.locationArea})
                  </p>
                </div>
                <div className="text-right">
                  <span className="inline-block rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1 text-xs font-bold text-amber-300">
                    {detail.status}
                  </span>
                  <div className="mt-1.5 text-xs text-[var(--color-text-muted)]">
                    {detail.durationMinutes}m + <strong className="text-teal-300">{detail.extraTimeMinutes}m extra</strong>
                  </div>
                </div>
              </div>
              <p className="mt-3 rounded-xl bg-[var(--color-bg-elevated)] p-3 text-xs text-[var(--color-text-secondary)]">
                {isBn ? detail.policyReasonBn : detail.policyReasonEn}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                <Link href={`/print/${detail.id}`} className="btn-primary text-xs">
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  <span>{isBn ? "বাংলা খসড়া আবেদন প্রিন্ট করুন" : "Printable Bangla Draft"}</span>
                </Link>
                <button type="button" onClick={() => void handleGenerateSos()} className="btn-secondary text-xs">
                  <ShieldAlert className="h-4 w-4 text-amber-300" aria-hidden="true" />
                  <span>{isBn ? "প্রাইভেসি-সেফ SOS লিংক তৈরি" : "Generate Privacy-Safe SOS Link"}</span>
                </button>
              </div>

              {sosResult && (
                <div className="mt-4 rounded-xl border border-amber-400/40 bg-amber-500/10 p-4 text-xs">
                  <div className="font-bold text-amber-300">Privacy-Safe Public SOS Link (Zero PII)</div>
                  <p className="mt-1">{sosResult.publicSummary}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Link href={sosResult.sosUrl.replace(/^https?:\/\/[^/]+/, "")} className="underline text-teal-300 font-semibold">
                      Open Public SOS Page
                    </Link>
                    <span className="text-[var(--color-text-muted)]">• {sosResult.privacyNote}</span>
                  </div>
                </div>
              )}
            </section>

            {/* Primary & Backup Matches */}
            <section className="glass-card p-6">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-teal-300" aria-hidden="true" />
                <h2 className="text-xl font-bold">{isBn ? "মনোনীত প্রাইমারি ও ব্যাকআপ শ্রুতিলিপিকার" : "Nominated Primary & Backup Scribes"}</h2>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {(detail.matches ?? []).map((m) => (
                  <div key={m.id} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        m.slotType === "PRIMARY" ? "bg-teal-500/20 text-teal-300" : "bg-sky-500/20 text-sky-300"
                      }`}>
                        {m.slotType}
                      </span>
                      <span className="text-xs font-semibold text-amber-300">{m.status}</span>
                    </div>
                    <div className="mt-2 font-bold">{m.scribeName}</div>
                    <p className="mt-1 text-xs text-[var(--color-text-muted)]">{m.matchExplanation}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
                      <span className={`rounded px-2 py-0.5 ${m.safeguardingCleared ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-300"}`}>
                        {m.safeguardingCleared ? "Safeguarding Cleared" : "Guardian Consent Pending"}
                      </span>
                      <span className="rounded bg-white/10 px-2 py-0.5">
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
                        <button type="button" onClick={() => void handleWithdraw(m.id)} className="rounded-full border border-red-400/40 px-3 py-1 text-xs font-semibold text-red-300 hover:bg-red-500/10">
                          {m.slotType === "PRIMARY" ? "Simulate Primary Cancel" : "Withdraw"}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              {consentResult && (
                <div className="mt-4 rounded-xl border border-violet-400/40 bg-violet-500/10 p-3.5 text-xs">
                  <div className="font-bold text-violet-300">Guardian Safeguarding Link (Simulated SMS)</div>
                  <p className="mt-1 text-[var(--color-text-secondary)]">{consentResult.simulatedSmsNotice}</p>
                  <Link href={consentResult.consentUrl.replace(/^https?:\/\/[^/]+/, "")} className="mt-1.5 inline-block font-semibold text-teal-300 underline">
                    Open Guardian Consent Page
                  </Link>
                </div>
              )}
            </section>

            {/* Transparent Candidate Discovery */}
            <section className="glass-card p-6">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-cyan-300" aria-hidden="true" />
                <h2 className="text-xl font-bold">{isBn ? "যাচাইকৃত ও ব্যাখ্যাযোগ্য প্রার্থী তালিকা" : "Explainable Scribe Candidates"}</h2>
              </div>
              <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                {isBn
                  ? "হার্ড ফিল্টার (পলিসি গ্রেড, ভেরিফিকেশন, কনফ্লিক্ট) আগে প্রয়োগ করা হয়; ক্লাস ৯ প্রার্থী SSC-তে অটো বাতিল দেখবেন।"
                  : "Hard policy filters run before soft preference ranking. Notice Class 9 is explicitly rejected for SSC."}
              </p>

              <div className="mt-4 space-y-3">
                {candidates.map((c) => (
                  <div
                    key={c.scribeUserId}
                    className={`rounded-xl border p-4 ${
                      c.eligible
                        ? "border-[var(--color-border)] bg-[var(--color-bg-elevated)]"
                        : "border-red-400/35 bg-red-500/5"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 font-bold">
                          {c.eligible ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-400" aria-hidden="true" />
                          )}
                          <span>{c.fullName}</span>
                        </div>
                        <div className="text-xs text-[var(--color-text-muted)]">
                          {c.institution} • Class {c.gradeLevel} • {c.serviceArea} • {c.languages}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {c.eligible ? (
                          <span className="rounded-full bg-emerald-500/15 px-3 py-0.5 text-xs font-bold text-emerald-300">
                            Score: {c.matchScore}/100
                          </span>
                        ) : (
                          <span className="rounded-full bg-red-500/15 px-3 py-0.5 text-xs font-bold text-red-300">
                            REJECTED
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="mt-2 text-xs text-[var(--color-text-secondary)]">
                      {isBn ? c.policyExplanationBn : c.policyExplanationEn} — {c.scoreExplanation}
                    </p>
                    {c.eligible && (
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
                ))}
              </div>
            </section>
          </div>

          {/* Right 4 cols: 7-Day Readiness Tracker */}
          <aside className="space-y-6 lg:col-span-4">
            <section className="glass-card p-6">
              <div className="flex items-center gap-2">
                <CalendarClock className="h-5 w-5 text-amber-300" aria-hidden="true" />
                <h2 className="text-lg font-bold">{isBn ? "৭-দিনের প্রস্তুতি ট্র্যাকার" : "7-Day Readiness Tracker"}</h2>
              </div>
              <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                {isBn
                  ? "এটি প্ল্যাটফর্মের অভ্যন্তরীণ প্রস্তুতি লক্ষ্যমাত্রা — স্বয়ংক্রিয় আইনি সার্টিফিকেট নয়।"
                  : "Internal readiness target, not a legal compliance certificate."}
              </p>

              <ol className="mt-4 space-y-2.5">
                {(detail.readiness ?? []).map((t) => (
                  <li key={t.id} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold">{isBn ? t.titleBn : t.titleEn}</span>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        t.status === "COMPLETED"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : t.status === "OVERDUE"
                            ? "bg-red-500/20 text-red-300"
                            : t.status === "AT_RISK"
                              ? "bg-amber-500/20 text-amber-300"
                              : "bg-slate-500/20 text-slate-300"
                      }`}>
                        {t.status === "COMPLETED" && "✓ "}
                        {t.status === "AT_RISK" && <AlertTriangle className="mr-0.5 inline h-3 w-3" />}
                        {t.status}
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] text-[var(--color-text-muted)]">
                      Owner: {t.ownerRole} {t.evidenceNote ? `• ${t.evidenceNote}` : ""}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          </aside>
        </div>
      )}
    </div>
  );
}
