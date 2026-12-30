"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  FileText,
  Plus,
  RefreshCw,
  Search,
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

type TabKey = "overview" | "scribes" | "checklist";

export default function ExamineePortalPage() {
  const { lang, user, authLoading } = useApp();
  const { pushToast } = useToast();
  const isBn = lang === "bn";

  const [tab, setTab] = useState<TabKey>("overview");
  const [requests, setRequests] = useState<ExamRequestDto[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ExamRequestDto | null>(null);
  const [candidates, setCandidates] = useState<CandidateDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [sosResult, setSosResult] = useState<{ sosUrl: string; publicSummary: string } | null>(null);
  const [consentResult, setConsentResult] = useState<{ consentUrl: string; simulatedSmsNotice: string } | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [scribeQuery, setScribeQuery] = useState("");
  const [scribeFilter, setScribeFilter] = useState<"ALL" | "ELIGIBLE" | "INELIGIBLE" | "ASSIGNED">("ALL");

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
      pushToast(isBn ? "নতুন আবেদন তৈরি হয়েছে।" : "Exam request created.", "success");
      await loadList();
      setSelectedId(created.id);
      setTab("overview");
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
      pushToast(`${slotType} scribe nominated.`, "success");
      await loadDetail(selectedId);
      setTab("overview");
    } catch (e) {
      pushToast(e instanceof ApiClientError ? e.message : "Nomination failed", "error");
    }
  };

  const handleWithdraw = async (matchId: string) => {
    if (!selectedId) return;
    try {
      const res = await apiRequest<{ backupPromoted: boolean; promotedScribeName?: string }>(
        `/api/v1/matches/${matchId}/withdraw`,
        { method: "POST", body: JSON.stringify({ reason: "Demo: primary unavailable" }) }
      );
      pushToast(
        res.backupPromoted
          ? isBn
            ? `ব্যাকআপ (${res.promotedScribeName}) প্রাইমারি হিসেবে প্রমোট হয়েছে।`
            : `Backup (${res.promotedScribeName}) promoted to Primary.`
          : isBn
            ? "ম্যাচ প্রত্যাহার হয়েছে। জরুরি লিংক তৈরি করুন।"
            : "Withdrawn. Generate an SOS link if needed.",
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
      const res = await apiRequest<{ sosUrl: string; publicSummary: string }>(
        `/api/v1/examination-requests/${selectedId}/sos-link`,
        { method: "POST" }
      );
      setSosResult(res);
      pushToast("Privacy-safe SOS link created.", "success");
    } catch (e) {
      pushToast(e instanceof ApiClientError ? e.message : "Could not create SOS link", "error");
    }
  };

  const handleConsentLink = async (matchId: string) => {
    try {
      const res = await apiRequest<{ consentUrl: string; simulatedSmsNotice: string }>(
        `/api/v1/matches/${matchId}/consent-link`,
        { method: "POST" }
      );
      setConsentResult(res);
      pushToast("Simulated consent link created.", "info");
    } catch (e) {
      pushToast(e instanceof ApiClientError ? e.message : "Could not create consent link", "error");
    }
  };

  if (authLoading || loading) {
    return (
      <DashboardShell title={isBn ? "পরীক্ষার্থী ড্যাশবোর্ড" : "Examinee Dashboard"}>
        <DashboardSkeleton />
      </DashboardShell>
    );
  }

  if (!user) {
    return (
      <DashboardShell title={isBn ? "পরীক্ষার্থী ড্যাশবোর্ড" : "Examinee Dashboard"}>
        <div className="saas-card mx-auto max-w-md p-10 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-[var(--color-warning)]" />
          <h2 className="mt-4 text-xl font-bold">{isBn ? "লগইন প্রয়োজন" : "Sign in required"}</h2>
          <Link href="/login" className="btn-primary mt-6">
            {isBn ? "লগইন করুন" : "Sign in"}
          </Link>
        </div>
      </DashboardShell>
    );
  }

  const assignedMatches = (detail?.matches ?? []).filter(
    (m) => m.status !== "WITHDRAWN" && m.status !== "REJECTED"
  );
  const assignedScribeIds = new Set(assignedMatches.map((m) => m.scribeUserId));
  const completedTasks = (detail?.readiness ?? []).filter((t) => t.status === "COMPLETED").length;
  const totalTasks = (detail?.readiness ?? []).length || 1;
  const readinessPct = Math.round((completedTasks / totalTasks) * 100);

  return (
    <DashboardShell
      title={isBn ? "পরীক্ষার্থী ড্যাশবোর্ড" : "Examinee Dashboard"}
      subtitle={detail ? `${detail.examName} • ${detail.subject}` : undefined}
      readAloudText={
        detail
          ? `${detail.examName}. Status ${detail.status}. Extra time ${detail.extraTimeMinutes} minutes. Readiness ${readinessPct} percent.`
          : undefined
      }
    >
      {/* Calm Control Bar: Request Selector + New Request */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          {requests.length > 0 && (
            <select
              aria-label={isBn ? "পরীক্ষা নির্বাচন করুন" : "Select exam request"}
              value={selectedId ?? ""}
              onChange={(e) => {
                setSelectedId(e.target.value);
                setSosResult(null);
                setConsentResult(null);
              }}
              className="input-field max-w-xs py-2 text-sm font-medium"
            >
              {requests.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.examLevel} — {r.subject} ({r.status})
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => selectedId && void loadDetail(selectedId)}
            className="btn-secondary px-3 py-2"
            aria-label="Refresh"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <button type="button" onClick={() => setShowCreate(!showCreate)} className="btn-primary">
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{isBn ? "নতুন আবেদন" : "New Request"}</span>
        </button>
      </div>

      {/* Collapsible New Request Form */}
      {showCreate && (
        <form onSubmit={handleCreate} className="saas-card grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-xs font-semibold">
            {isBn ? "পরীক্ষার স্তর" : "Exam Level"}
            <select value={form.examLevel} onChange={(e) => setForm({ ...form, examLevel: e.target.value })} className="input-field mt-1">
              <option value="SSC">SSC</option>
              <option value="HSC">HSC</option>
              <option value="JSC">JSC</option>
              <option value="UNIVERSITY">UNIVERSITY</option>
            </select>
          </label>
          <label className="text-xs font-semibold">
            {isBn ? "পরীক্ষার নাম" : "Exam Name"}
            <input required value={form.examName} onChange={(e) => setForm({ ...form, examName: e.target.value })} className="input-field mt-1" />
          </label>
          <label className="text-xs font-semibold">
            {isBn ? "বিষয়" : "Subject"}
            <input required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="input-field mt-1" />
          </label>
          <label className="text-xs font-semibold">
            {isBn ? "সময় (মিনিট)" : "Duration (min)"}
            <input type="number" min={15} max={360} value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })} className="input-field mt-1" />
          </label>
          <label className="text-xs font-semibold">
            {isBn ? "কেন্দ্র" : "Exam Centre"}
            <input required value={form.centreName} onChange={(e) => setForm({ ...form, centreName: e.target.value })} className="input-field mt-1" />
          </label>
          <label className="text-xs font-semibold">
            {isBn ? "এলাকা" : "Area"}
            <input required value={form.locationArea} onChange={(e) => setForm({ ...form, locationArea: e.target.value })} className="input-field mt-1" />
          </label>
          <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
            <button type="submit" className="btn-primary">{isBn ? "সংরক্ষণ করুন" : "Save Request"}</button>
            <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary">{isBn ? "বাতিল" : "Cancel"}</button>
          </div>
        </form>
      )}

      {!detail && requests.length > 0 && <DashboardSkeleton />}

      {detail && (
        <div className="space-y-6">
          {/* 4 Calm, Spacious KPI Cards */}
          <section className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Key metrics">
            <div className="saas-card p-5">
              <div className="flex items-center justify-between text-xs font-medium text-[var(--color-text-muted)]">
                <span>{isBn ? "অবস্থা" : "Status"}</span>
                <ShieldCheck className="h-4 w-4 text-[var(--color-brand-primary)]" />
              </div>
              <div className="mt-2 break-words text-base font-bold sm:text-xl">{detail.status.replace("_", " ")}</div>
              <div className="mt-1 text-xs text-[var(--color-text-muted)]">{detail.policyVersion}</div>
            </div>

            <div className="saas-card p-5">
              <div className="flex items-center justify-between text-xs font-medium text-[var(--color-text-muted)]">
                <span>{isBn ? "অতিরিক্ত সময়" : "Extra Time"}</span>
                <Clock className="h-4 w-4 text-[var(--color-brand-accent)]" />
              </div>
              <div className="mt-2 text-xl font-bold text-[var(--color-brand-primary)] sm:text-2xl">+{detail.extraTimeMinutes}m</div>
              <div className="mt-1 text-xs text-[var(--color-text-muted)]">{detail.durationMinutes}m → {detail.durationMinutes + detail.extraTimeMinutes}m</div>
            </div>

            <div className="saas-card p-5">
              <div className="flex items-center justify-between text-xs font-medium text-[var(--color-text-muted)]">
                <span>{isBn ? "প্রস্তুতি" : "Readiness"}</span>
                <CalendarClock className="h-4 w-4 text-[var(--color-success)]" />
              </div>
              <div className="mt-2 text-xl font-bold sm:text-2xl">{readinessPct}%</div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-bg-elevated)]">
                <div className="h-full rounded-full bg-[var(--color-brand-primary)]" style={{ width: `${readinessPct}%` }} />
              </div>
            </div>

            <div className="saas-card p-5">
              <div className="flex items-center justify-between text-xs font-medium text-[var(--color-text-muted)]">
                <span>{isBn ? "শ্রুতিলিপিকার" : "Scribes"}</span>
                <Users className="h-4 w-4 text-[var(--color-brand-primary)]" />
              </div>
              <div className="mt-2 text-xl font-bold sm:text-2xl">{assignedMatches.length} / 2</div>
              <div className="mt-1 text-xs text-[var(--color-text-muted)]">{isBn ? "মূল ও বিকল্প" : "Primary & backup"}</div>
            </div>
          </section>

          {/* Clean Progressive-Disclosure Tabs */}
          <div role="tablist" aria-label="Dashboard sections" className="flex gap-1 border-b border-[var(--color-border)]">
            {([
              { id: "overview", bn: "সারসংক্ষেপ", en: "Overview" },
              { id: "scribes", bn: `শ্রুতিলিপিকার (${candidates.length})`, en: `Find Scribes (${candidates.length})` },
              { id: "checklist", bn: `প্রস্তুতি (${completedTasks}/${totalTasks})`, en: `Checklist (${completedTasks}/${totalTasks})` },
            ] as const).map((t) => (
              <button
                key={t.id}
                role="tab"
                type="button"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`border-b-2 px-4 py-3 text-sm font-semibold transition ${
                  tab === t.id
                    ? "border-[var(--color-brand-primary)] text-[var(--color-brand-primary)]"
                    : "border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
                }`}
              >
                {isBn ? t.bn : t.en}
              </button>
            ))}
          </div>

          {/* TAB 1: Clean Overview */}
          {tab === "overview" && (
            <div className="space-y-6">
              <section className="saas-card flex flex-wrap items-center justify-between gap-4 p-6">
                <div className="min-w-0">
                  <h2 className="text-lg font-bold">{detail.centreName}</h2>
                  <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                    {detail.locationArea} • {detail.preferredLanguage} • {detail.durationMinutes} min (+{detail.extraTimeMinutes}m extra)
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/print/${detail.id}`} className="btn-primary">
                    <FileText className="h-4 w-4" />
                    <span>{isBn ? "বাংলা খসড়া" : "Printable Draft"}</span>
                  </Link>
                  <button type="button" onClick={() => void handleGenerateSos()} className="btn-secondary">
                    <ShieldAlert className="h-4 w-4 text-[var(--color-brand-accent)]" />
                    <span>{isBn ? "জরুরি লিংক" : "SOS Link"}</span>
                  </button>
                </div>
              </section>

              {sosResult && (
                <div className="saas-card flex flex-wrap items-center justify-between gap-3 border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] p-4 text-sm">
                  <span>{sosResult.publicSummary}</span>
                  <Link href={sosResult.sosUrl.replace(/^https?:\/\/[^/]+/, "")} className="font-bold text-[var(--color-brand-primary)] underline">
                    Open SOS →
                  </Link>
                </div>
              )}

              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold">{isBn ? "নির্বাচিত শ্রুতিলিপিকার" : "Assigned Scribes"}</h2>
                  <button type="button" onClick={() => setTab("scribes")} className="text-link text-xs">
                    {isBn ? "সব প্রার্থী দেখুন →" : "Browse all →"}
                  </button>
                </div>

                {(detail.matches ?? []).length === 0 ? (
                  <div className="saas-card p-8 text-center text-sm text-[var(--color-text-muted)]">
                    {isBn ? "এখনো কাউকে নির্বাচন করা হয়নি।" : "No scribes nominated yet."}
                  </div>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {(detail.matches ?? []).map((m) => (
                      <div key={m.id} className="saas-card flex flex-col justify-between gap-4 p-5">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className={`status-badge ${m.slotType === "PRIMARY" ? "status-success" : "status-warning"}`}>
                              {m.slotType}
                            </span>
                            <span className="text-xs font-semibold text-[var(--color-text-muted)]">{m.status}</span>
                          </div>
                          <div className="mt-3 text-base font-bold">{m.scribeName}</div>
                          <div className="mt-1 text-xs text-[var(--color-text-muted)]">
                            Authority: {m.authorityDecision} • {m.safeguardingCleared ? "Safeguarding cleared" : "Consent pending"}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {m.safeguardingRequired && !m.safeguardingCleared && m.status !== "WITHDRAWN" && (
                            <button type="button" onClick={() => void handleConsentLink(m.id)} className="btn-secondary px-3 py-1.5 text-xs">
                              Consent Link
                            </button>
                          )}
                          {m.status !== "WITHDRAWN" && m.status !== "REJECTED" && (
                            <button
                              type="button"
                              onClick={() => void handleWithdraw(m.id)}
                              className="rounded-lg border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--color-danger)]"
                            >
                              Withdraw
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {consentResult && (
                  <div className="saas-card p-4 text-xs">
                    <span className="text-[var(--color-text-secondary)]">{consentResult.simulatedSmsNotice} </span>
                    <Link href={consentResult.consentUrl.replace(/^https?:\/\/[^/]+/, "")} className="font-bold text-[var(--color-brand-primary)] underline">
                      Open Consent →
                    </Link>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* TAB 2: Searchable & Filterable Candidate List */}
          {tab === "scribes" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative w-full max-w-sm">
                  <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[var(--color-text-muted)]" />
                  <input
                    value={scribeQuery}
                    onChange={(e) => setScribeQuery(e.target.value)}
                    placeholder={isBn ? "নাম, প্রতিষ্ঠান বা এলাকা খুঁজুন..." : "Search name, school or area..."}
                    className="input-field pl-10 text-sm"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {([
                    { id: "ALL", label: "All" },
                    { id: "ELIGIBLE", label: "Eligible" },
                    { id: "INELIGIBLE", label: "Ineligible" },
                    { id: "ASSIGNED", label: "Assigned" },
                  ] as const).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setScribeFilter(f.id)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                        scribeFilter === f.id
                          ? "bg-[var(--color-brand-primary)] text-[var(--color-brand-primary-text)]"
                          : "border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-text-secondary)]"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                {candidates
                  .filter((c) => {
                    const q = scribeQuery.trim().toLowerCase();
                    const okQ =
                      !q ||
                      c.fullName.toLowerCase().includes(q) ||
                      c.institution.toLowerCase().includes(q) ||
                      c.serviceArea.toLowerCase().includes(q);
                    if (!okQ) return false;
                    const assigned = assignedScribeIds.has(c.scribeUserId);
                    if (scribeFilter === "ASSIGNED") return assigned;
                    if (scribeFilter === "ELIGIBLE") return c.eligible && c.policyOutcome !== "REJECTED";
                    if (scribeFilter === "INELIGIBLE") return c.policyOutcome === "REJECTED";
                    return true;
                  })
                  .map((c) => {
                    const isAssigned = assignedScribeIds.has(c.scribeUserId);
                    const rejected = c.policyOutcome === "REJECTED";
                    return (
                      <div key={c.scribeUserId} className="saas-card flex flex-wrap items-center justify-between gap-4 p-5">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            {rejected ? (
                              <XCircle className="h-4 w-4 shrink-0 text-[var(--color-danger)]" />
                            ) : (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--color-success)]" />
                            )}
                            <span className="font-bold">{c.fullName}</span>
                          </div>
                          <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                            Class {c.gradeLevel} • {c.institution} • {c.serviceArea}
                          </p>
                          <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
                            {isBn ? c.policyExplanationBn : c.policyExplanationEn}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {isAssigned ? (
                            <span className="status-badge status-success">ASSIGNED</span>
                          ) : rejected ? (
                            <span className="status-badge status-danger">INELIGIBLE</span>
                          ) : c.eligible ? (
                            <>
                              <span className="status-badge status-success">{c.matchScore}%</span>
                              <button type="button" onClick={() => void handleNominate(c.scribeUserId, "PRIMARY")} className="btn-primary px-3 py-1.5 text-xs">
                                Primary
                              </button>
                              <button type="button" onClick={() => void handleNominate(c.scribeUserId, "BACKUP")} className="btn-secondary px-3 py-1.5 text-xs">
                                Backup
                              </button>
                            </>
                          ) : (
                            <span className="status-badge status-warning">CONFLICT</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* TAB 3: Clean 7-Day Checklist */}
          {tab === "checklist" && (
            <div className="saas-card divide-y divide-[var(--color-border)]">
              {(detail.readiness ?? []).map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-4 px-5 py-4">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold">{isBn ? t.titleBn : t.titleEn}</div>
                    <div className="text-xs text-[var(--color-text-muted)]">{t.ownerRole}{t.evidenceNote ? ` • ${t.evidenceNote}` : ""}</div>
                  </div>
                  <span className={`status-badge shrink-0 ${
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
              ))}
            </div>
          )}
        </div>
      )}
    </DashboardShell>
  );
}
