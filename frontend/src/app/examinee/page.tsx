"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useCallback, useEffect, useState } from "react";
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { useApp } from "@/shared/components/AppContext";
import { useToast } from "@/components/ToastProvider";
import { DashboardShell } from "@/components/DashboardShell";
import { ExamCountdown } from "@/components/ExamCountdown";
import { DashboardSkeleton } from "@/components/Skeleton";
import { DonutRingChart, HorizontalMeterList, StatusBarChart } from "@/components/AnalyticsCharts";
import { cleanDisplayName } from "@/components/RoleHome";
import { apiRequest, ApiClientError } from "@/shared/lib/api";
import { useFocusTrap } from "@/shared/lib/useFocusTrap";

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
  // Optional fields the backend may add; rendered only when present.
  deadlineAt?: string;
  late?: boolean;
  evidenceStatus?: string;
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
  // Optional fields the backend may add; rendered only when present.
  lateRequest?: boolean;
  lateRequestWarning?: string;
  lateRequestWarningBn?: string;
  lateRequestWarningEn?: string;
  disabilityEvidenceStatus?: string;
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

type TabKey = "overview" | "analytics" | "scribes" | "checklist";

function ExamineePortalContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { lang, user, authLoading } = useApp();
  const { pushToast } = useToast();
  const isBn = lang === "bn";

  const rawTab = searchParams?.get("tab");
  const tab: TabKey =
    rawTab === "scribes" || rawTab === "checklist" || rawTab === "analytics" || rawTab === "overview"
      ? rawTab
      : "overview";
  const setTab = useCallback(
    (next: TabKey) => {
      router.replace(`/examinee?tab=${next}`, { scroll: false });
    },
    [router],
  );
  const [requests, setRequests] = useState<ExamRequestDto[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ExamRequestDto | null>(null);
  const [candidates, setCandidates] = useState<CandidateDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [sosResult, setSosResult] = useState<{ sosUrl: string; publicSummary: string } | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [scribeQuery, setScribeQuery] = useState("");
  const [scribeFilter, setScribeFilter] = useState<"ALL" | "ELIGIBLE" | "INELIGIBLE" | "ASSIGNED">("ALL");
  const [evidenceType, setEvidenceType] = useState("DISABILITY_CERTIFICATE");
  const [evidenceBusy, setEvidenceBusy] = useState(false);
  const createModalRef = useFocusTrap<HTMLFormElement>(showCreate, () => setShowCreate(false));

  const [form, setForm] = useState({
    examStartsAt: (() => {
      const d = new Date(Date.now() + 9 * 24 * 60 * 60 * 1000);
      d.setHours(10, 0, 0, 0);
      const pad = (n: number) => String(n).padStart(2, "0");
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    })(),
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
      if (list.length > 0) {
        setSelectedId((prev) => prev ?? list[0].id);
      }
    } catch (e) {
      pushToast(e instanceof ApiClientError ? e.message : "Could not load requests", "error");
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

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
    const startsAt = new Date(form.examStartsAt);
    if (Number.isNaN(startsAt.getTime()) || startsAt.getTime() <= Date.now()) {
      pushToast(isBn ? "পরীক্ষার তারিখ ও সময় ভবিষ্যতে হতে হবে।" : "Exam date and time must be in the future.", "error");
      return;
    }
    try {
      const created = await apiRequest<ExamRequestDto>("/api/v1/examination-requests", {
        method: "POST",
        body: JSON.stringify({
          examLevel: form.examLevel,
          examName: form.examName,
          subject: form.subject,
          examStartsAt: startsAt.toISOString(),
          durationMinutes: form.durationMinutes,
          centreName: form.centreName,
          locationArea: form.locationArea,
          preferredLanguage: form.preferredLanguage,
          requiredAccommodations: form.requiredAccommodations,
        }),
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

  const [practiceBusy, setPracticeBusy] = useState(false);
  const handleConfirmPractice = async () => {
    if (!selectedId) return;
    setPracticeBusy(true);
    try {
      await apiRequest(`/api/v1/examination-requests/${selectedId}/practice`, { method: "POST" });
      pushToast(isBn ? "অনুশীলনী বৈঠক নিশ্চিত হয়েছে।" : "Practice meeting confirmed.", "success");
      await loadDetail(selectedId);
    } catch (e) {
      pushToast(e instanceof ApiClientError ? e.message : "Practice confirmation failed", "error");
    } finally {
      setPracticeBusy(false);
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

  const submitEvidence = async () => {
    if (!selectedId) return;
    setEvidenceBusy(true);
    try {
      await apiRequest(`/api/v1/examination-requests/${selectedId}/readiness/disability-evidence`, {
        method: "POST",
        body: JSON.stringify({ evidenceType }),
      });
      pushToast(isBn ? "প্রমাণপত্রের ধরন জমা হয়েছে।" : "Evidence type submitted.", "success");
      await loadDetail(selectedId);
    } catch (e) {
      pushToast(e instanceof ApiClientError ? e.message : "Evidence submission failed", "error");
    } finally {
      setEvidenceBusy(false);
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

  const tabTitles: Record<TabKey, { bn: string; en: string }> = {
    overview: { bn: "ওভারভিউ", en: "Overview" },
    analytics: { bn: "অ্যানালিটিক্স", en: "Analytics" },
    scribes: { bn: "শ্রুতিলিপিকার খুঁজুন", en: "Find Scribes" },
    checklist: { bn: "প্রস্তুতি ও প্র্যাকটিস", en: "Readiness & Practice" },
  };

  return (
    <DashboardShell
      title={isBn ? tabTitles[tab].bn : tabTitles[tab].en}
      subtitle={detail ? `${detail.examLevel} • ${detail.subject}` : undefined}
      readAloudText={
        detail
          ? `${detail.examName}. Status ${detail.status}. Extra time ${detail.extraTimeMinutes} minutes. Readiness ${readinessPct} percent.`
          : undefined
      }
    >
      <div className="space-y-6">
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

        <button type="button" onClick={() => setShowCreate(!showCreate)} className="btn-primary mr-0.5 shrink-0">
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{isBn ? "নতুন আবেদন" : "New Request"}</span>
        </button>
      </div>

      {user.role !== "EXAMINEE" && user.role !== "ADMIN" && user.role !== "SUPER_ADMIN" && (
        <div className="saas-card flex flex-wrap items-center justify-between gap-3 border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] p-4 text-sm">
          <span>{isBn ? "এটি পরীক্ষার্থীদের ড্যাশবোর্ড। আপনার নিজের ড্যাশবোর্ড আলাদা।" : "This is the examinee dashboard. Your own dashboard is separate."}</span>
          <Link href={user.role === "SCRIBE" ? "/scribe" : "/authority"} className="btn-primary px-4 py-1.5 text-xs">
            {isBn ? "আমার ড্যাশবোর্ড খুলুন" : "Open My Dashboard"}
          </Link>
        </div>
      )}

      {requests.length === 0 && !showCreate && (
        <div className="space-y-6">
          <section className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label={isBn ? "সারসংক্ষেপ" : "Summary"}>
            <div className="saas-card p-5">
              <div className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                {isBn ? "মোট আবেদন" : "Exam Requests"}
              </div>
              <div className="mt-2 text-2xl font-bold text-[var(--color-brand-primary)]">0</div>
              <div className="mt-1 text-xs text-[var(--color-text-muted)]">{isBn ? "শুরু করতে তৈরি করুন" : "Ready to create"}</div>
            </div>
            <div className="saas-card p-5">
              <div className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                {isBn ? "মূল শ্রুতিলেখক" : "Primary Scribe"}
              </div>
              <div className="mt-2 text-2xl font-bold">0 / 1</div>
              <div className="mt-1 text-xs text-[var(--color-warning)]">{isBn ? "অপেক্ষমাণ" : "Not assigned"}</div>
            </div>
            <div className="saas-card p-5">
              <div className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                {isBn ? "ব্যাকআপ শ্রুতিলেখক" : "Backup Scribe"}
              </div>
              <div className="mt-2 text-2xl font-bold">0 / 1</div>
              <div className="mt-1 text-xs text-[var(--color-text-muted)]">{isBn ? "সুরক্ষা ব্যাকআপ" : "Swap protection"}</div>
            </div>
            <div className="saas-card p-5">
              <div className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                {isBn ? "অতিরিক্ত সময়" : "Extra Time"}
              </div>
              <div className="mt-2 text-2xl font-bold text-[var(--color-success)]">0m</div>
              <div className="mt-1 text-xs text-[var(--color-text-muted)]">{isBn ? "নীতিমালা ২০২৫ অনুযায়ী" : "Policy 2025.1-BD"}</div>
            </div>
          </section>

          <section className="saas-card p-10 text-center">
            <FileText className="mx-auto h-10 w-10 text-[var(--color-brand-primary)]" aria-hidden="true" />
            <h2 className="mt-4 text-xl font-bold">{isBn ? "এখনো কোনো পরীক্ষার আবেদন নেই" : "No exam request yet"}</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-[var(--color-text-secondary)]">
              {isBn
                ? "প্রথম আবেদন তৈরি করলেই এখানে অবস্থা, শ্রুতিলিপিকার ও প্রস্তুতির তালিকা দেখা যাবে।"
                : "Create your first request to unlock scribe matching, policy extra time, and readiness tracking."}
            </p>
            <button type="button" onClick={() => setShowCreate(true)} className="btn-primary mt-6">
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{isBn ? "নতুন আবেদন তৈরি করুন" : "Create a request"}</span>
            </button>
          </section>
        </div>
      )}

      {/* New Request Popup Modal */}
      {showCreate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowCreate(false);
          }}
        >
          <form
            ref={createModalRef}
            onSubmit={handleCreate}
            role="dialog"
            aria-modal="true"
            aria-label={isBn ? "নতুন আবেদন" : "New Exam Request"}
            className="saas-card max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between border-b border-[var(--color-border)] pb-3">
              <div>
                <h2 className="text-lg font-bold">{isBn ? "নতুন পরীক্ষার আবেদন" : "New Exam Support Request"}</h2>
                <p className="text-xs text-[var(--color-text-muted)]">
                  {isBn ? "তথ্য দিয়ে সংরক্ষণ করুন — নীতিমালা অনুযায়ী অতিরিক্ত সময় হিসাব হবে।" : "Policy engine computes eligibility & extra time automatically."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                aria-label="Close"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--color-border-strong)] hover:border-[var(--color-brand-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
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
          <label className="text-xs font-semibold">
            {isBn ? "পরীক্ষার তারিখ ও সময়" : "Exam date & time"}
            <input
              required
              type="datetime-local"
              value={form.examStartsAt}
              onChange={(e) => setForm({ ...form, examStartsAt: e.target.value })}
              className="input-field mt-1"
            />
          </label>
          <label className="text-xs font-semibold">
            {isBn ? "পছন্দের ভাষা" : "Preferred language"}
            <select value={form.preferredLanguage} onChange={(e) => setForm({ ...form, preferredLanguage: e.target.value })} className="input-field mt-1">
              <option value="Bangla">{isBn ? "বাংলা" : "Bangla"}</option>
              <option value="English">English</option>
              <option value="Bangla + English">{isBn ? "বাংলা + English" : "Bangla + English"}</option>
            </select>
          </label>
          <label className="text-xs font-semibold sm:col-span-2">
            {isBn ? "প্রয়োজনীয় সুবিধা (accommodations)" : "Required accommodations"}
            <textarea
              rows={2}
              value={form.requiredAccommodations}
              onChange={(e) => setForm({ ...form, requiredAccommodations: e.target.value })}
              placeholder={isBn ? "যেমন: বড় হরফের প্রশ্নপত্র, শান্ত বসার জায়গা" : "e.g. Large-print question paper, quiet seating"}
              className="input-field mt-1"
            />
          </label>
            </div>
            <div className="mt-5 flex justify-end gap-2 border-t border-[var(--color-border)] pt-4">
              <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary">{isBn ? "বাতিল" : "Cancel"}</button>
              <button type="submit" className="btn-primary">{isBn ? "সংরক্ষণ করুন" : "Save Request"}</button>
            </div>
          </form>
        </div>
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

          {/* Navigation is cleanly handled by the left sidebar (zero duplicate in-page tab bar). */}

          {/* TAB: ANALYTICS */}
          {tab === "analytics" && (
            <div className="space-y-6">
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <DonutRingChart
                    title={isBn ? "প্রস্তুতির অগ্রগতি" : "Readiness Progress"}
                    centerValue={`${readinessPct}%`}
                    centerLabel={isBn ? "সম্পন্ন" : "Complete"}
                    segments={[
                      { label: isBn ? "সম্পন্ন" : "Completed", value: completedTasks, color: "var(--color-success)" },
                      { label: isBn ? "অপেক্ষমাণ" : "Pending", value: (detail.readiness ?? []).filter((t) => t.status === "PENDING").length, color: "var(--color-warning)" },
                      { label: isBn ? "সময়োত্তীর্ণ" : "Overdue", value: (detail.readiness ?? []).filter((t) => t.status === "OVERDUE").length, color: "var(--color-danger)" },
                    ]}
                  />
                </div>
                <div className="lg:col-span-7">
                  <StatusBarChart
                    title={isBn ? "পরীক্ষার সময় বনাম অতিরিক্ত সময় (মিনিট)" : "Exam Duration vs Extra Time (min)"}
                    data={[
                      { label: isBn ? "মূল সময়" : "Base", value: detail.durationMinutes, color: "var(--color-brand-primary)" },
                      { label: isBn ? "অতিরিক্ত" : "Extra", value: detail.extraTimeMinutes, color: "var(--color-brand-accent)" },
                      { label: isBn ? "মোট সময়" : "Total", value: detail.durationMinutes + detail.extraTimeMinutes, color: "var(--color-success)" },
                    ]}
                  />
                </div>
              </div>
              <HorizontalMeterList
                title={isBn ? "শ্রুতিলেখক পুলের বিশ্লেষণ" : "Candidate Pool Breakdown"}
                total={Math.max(1, candidates.length)}
                items={[
                  { label: isBn ? "নীতিমালায় যোগ্য" : "Policy Eligible", value: candidates.filter((c) => c.eligible && c.policyOutcome !== "REJECTED").length, color: "var(--color-success)" },
                  { label: isBn ? "নির্বাচিত" : "Assigned", value: assignedMatches.length, color: "var(--color-brand-primary)" },
                  { label: isBn ? "অযোগ্য" : "Ineligible", value: candidates.filter((c) => c.policyOutcome === "REJECTED").length, color: "var(--color-danger)" },
                ]}
              />
            </div>
          )}

          {/* TAB 1: Clean Overview */}
          {tab === "overview" && (
            <div className="space-y-6">
              <section className="saas-card flex flex-wrap items-center justify-between gap-4 p-6">
                <div className="min-w-0">
                  <h2 className="text-lg font-bold">{detail.centreName}</h2>
                  <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                    {detail.locationArea} • {detail.preferredLanguage} • {detail.durationMinutes} min (+{detail.extraTimeMinutes}m extra)
                    <br />
                    {isBn ? "পরীক্ষা: " : "Exam: "}
                    {new Date(detail.examStartsAt).toLocaleString(isBn ? "bn-BD" : "en-GB", { dateStyle: "medium", timeStyle: "short" })}
                    {detail.requiredAccommodations ? ` • ${detail.requiredAccommodations}` : ""}
                  </p>
                  <p className="mt-2">
                    <ExamCountdown startsAt={detail.examStartsAt} isBn={isBn} />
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
                <div className="saas-card flex flex-wrap items-center justify-between gap-3 border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] p-4 text-xs">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="font-bold text-[var(--color-text-primary)]">{sosResult.publicSummary}</div>
                    <code className="block truncate font-mono text-[11px] text-[var(--color-text-secondary)]">
                      {sosResult.sosUrl}
                    </code>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(sosResult.sosUrl);
                          pushToast(isBn ? "SOS লিংক কপি হয়েছে।" : "SOS link copied.", "success");
                        } catch {
                          pushToast(isBn ? "কপি করা যায়নি।" : "Could not copy link.", "error");
                        }
                      }}
                      className="btn-secondary px-3 py-1.5 text-xs"
                    >
                      <Copy className="h-3.5 w-3.5" /> {isBn ? "কপি" : "Copy"}
                    </button>
                    <Link
                      href={sosResult.sosUrl.replace(/^https?:\/\/[^/]+/, "")}
                      className="btn-primary px-3 py-1.5 text-xs"
                    >
                      {isBn ? "SOS খুলুন →" : "Open SOS →"}
                    </Link>
                  </div>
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
                          <div className="mt-3 text-base font-bold">{cleanDisplayName(m.scribeName)}</div>
                          <div className="mt-1 text-xs text-[var(--color-text-muted)]">
                            Authority: {m.authorityDecision} • {m.safeguardingCleared ? "Safeguarding cleared" : "Consent pending"}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {m.safeguardingRequired && !m.safeguardingCleared && m.status !== "WITHDRAWN" && (
                            <span className="text-xs text-[var(--color-text-muted)]">
                              {isBn
                                ? "অভিভাবকের সম্মতি বাকি — অ্যাডমিন সিমুলেটেড SMS (ডেমো) পাঠাবেন; লিংক এখানে দেখানো হয় না।"
                                : "Guardian consent pending — an admin sends the simulated SMS (demo); the link is not shown here."}
                            </span>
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
                            <span className="font-bold">{cleanDisplayName(c.fullName)}</span>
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

          {/* TAB 3: Readiness checklist — actionable where an endpoint exists.
              There is no generic "complete task" API: tasks complete through
              their real workflow actions, except practice, which has its own
              POST /examination-requests/{id}/practice endpoint. */}
          {tab === "checklist" && (
            <div className="space-y-3">
              <p className="text-xs text-[var(--color-text-muted)]">
                {isBn
                  ? "প্রতিটি ধাপ সংশ্লিষ্ট কাজ শেষ হলেই নিজে থেকে সম্পন্ন হয়। অনুশীলনী বৈঠক এখান থেকে নিশ্চিত করা যায়।"
                  : "Each step completes automatically when its real action happens. The practice meeting can be confirmed here."}
              </p>
              <div className="saas-card space-y-1.5 p-4 text-xs text-[var(--color-text-secondary)]">
                <p>
                  {isBn
                    ? "সময়সীমা: আবেদন এবং প্রাইমারি ও ব্যাকআপ শ্রুতিলেখক নির্বাচন পরীক্ষার অন্তত ৭ দিন আগে শেষ করার লক্ষ্য; প্রতিটি ধাপের শেষ তারিখ নিচে দেখানো হয়েছে।"
                    : "Deadlines: the request and primary + backup scribe nomination target at least 7 days before the exam; each step's due date is shown below."}
                </p>
                {(detail.lateRequest ||
                  new Date(detail.examStartsAt).getTime() - Date.now() < 7 * 24 * 60 * 60 * 1000 ||
                  (detail.readiness ?? []).some((t) => t.late || t.status === "OVERDUE")) && (
                  <p role="alert" className="font-semibold text-[var(--color-warning)]">
                    {(isBn ? detail.lateRequestWarningBn : detail.lateRequestWarningEn) ??
                      detail.lateRequestWarning ??
                      (isBn
                        ? "সতর্কতা: এটি দেরিতে করা আবেদন হতে পারে (পরীক্ষার ৭ দিনের কম বাকি) — কিছু ধাপের সময় পেরিয়ে যেতে পারে, কর্তৃপক্ষের সিদ্ধান্ত লাগতে পারে।"
                        : "Warning: this may be a late request (less than 7 days before the exam) — some steps may already be overdue and authority review may be needed.")}
                  </p>
                )}
                {detail.disabilityEvidenceStatus && (
                  <p>
                    {isBn ? "প্রতিবন্ধকতার প্রমাণপত্রের অবস্থা: " : "Disability evidence status: "}
                    <span className="font-semibold">{detail.disabilityEvidenceStatus}</span>
                  </p>
                )}
              </div>
              <div className="saas-card divide-y divide-[var(--color-border)]">
                {(detail.readiness ?? []).map((t) => {
                  const done = t.status === "COMPLETED";
                  const primary = assignedMatches.find((m) => m.slotType === "PRIMARY");
                  const practiceReady =
                    !!primary &&
                    (primary.status === "ACCEPTED" || primary.status === "APPROVED") &&
                    (!primary.safeguardingRequired || primary.safeguardingCleared);
                  return (
                    <div key={t.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold">{isBn ? t.titleBn : t.titleEn}</div>
                        <div className="text-xs text-[var(--color-text-muted)]">
                          {t.ownerRole}
                          {(t.deadlineAt ?? t.dueAt) ? ` • ${isBn ? "শেষ সময়" : "Due"} ${new Date(t.deadlineAt ?? t.dueAt).toLocaleDateString(isBn ? "bn-BD" : "en-GB")}` : ""}
                          {t.evidenceStatus ? ` • ${isBn ? "প্রমাণপত্র" : "Evidence"}: ${t.evidenceStatus}` : ""}
                          {t.evidenceNote ? ` • ${t.evidenceNote}` : ""}
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        {!done && t.taskKey === "PRACTICE_MEETING" && (
                          <button
                            type="button"
                            disabled={practiceBusy || !practiceReady}
                            title={practiceReady ? undefined : isBn ? "আগে মূল শ্রুতিলিপিকার গ্রহণ ও সম্মতি শেষ করুন" : "Primary scribe must accept and consent must clear first"}
                            onClick={() => void handleConfirmPractice()}
                            className="btn-primary px-3 py-1.5 text-xs disabled:opacity-50"
                          >
                            {practiceBusy ? "…" : isBn ? "অনুশীলনী নিশ্চিত করুন" : "Confirm practice"}
                          </button>
                        )}
                        {!done && (t.taskKey === "PRIMARY_MATCH" || t.taskKey === "BACKUP_MATCH") && (
                          <button type="button" onClick={() => setTab("scribes")} className="btn-secondary px-3 py-1.5 text-xs">
                            {isBn ? "শ্রুতিলিপিকার বাছুন" : "Choose scribe"}
                          </button>
                        )}
                        {!done && t.taskKey === "GUARDIAN_CONSENT" && (
                          <span className="text-xs text-[var(--color-text-muted)]">
                            {isBn ? "অ্যাডমিন সিমুলেটেড SMS (ডেমো) পাঠাবেন" : "Admin sends simulated SMS (demo)"}
                          </span>
                        )}
                        {!done && t.taskKey === "DISABILITY_EVIDENCE" && (
                          <span className="flex flex-wrap items-center gap-1.5">
                            <label className="sr-only" htmlFor="evidence-type">{isBn ? "প্রমাণপত্রের ধরন" : "Evidence type"}</label>
                            <select id="evidence-type" value={evidenceType} onChange={(e) => setEvidenceType(e.target.value)} className="input-field w-auto py-1.5 text-xs">
                              <option value="DISABILITY_CERTIFICATE">{isBn ? "প্রতিবন্ধকতার সনদ" : "Disability certificate"}</option>
                              <option value="MEDICAL_CERTIFICATE">{isBn ? "চিকিৎসা সনদ" : "Medical certificate"}</option>
                              <option value="SCHOOL_LETTER">{isBn ? "প্রতিষ্ঠানের চিঠি" : "Institution letter"}</option>
                              <option value="OTHER">{isBn ? "অন্যান্য" : "Other"}</option>
                            </select>
                            <button type="button" disabled={evidenceBusy} onClick={() => void submitEvidence()} className="btn-primary px-3 py-1.5 text-xs disabled:opacity-50">
                              {evidenceBusy ? "…" : isBn ? "জমা দিন" : "Submit"}
                            </button>
                          </span>
                        )}
                        {!done && t.taskKey === "APPLICATION_DRAFT" && (
                          <Link href={`/print/${detail.id}`} className="btn-secondary px-3 py-1.5 text-xs">
                            {isBn ? "বাংলা খসড়া খুলুন" : "Open Bangla draft"}
                          </Link>
                        )}
                        <span className={`status-badge shrink-0 ${
                          done
                            ? "status-success"
                            : t.status === "OVERDUE"
                              ? "status-danger"
                              : t.status === "AT_RISK"
                                ? "status-warning"
                                : "border-[var(--color-border)] text-[var(--color-text-muted)]"
                        }`}>
                          {done ? (isBn ? "সম্পন্ন" : "Completed") : t.status}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
      </div>
    </DashboardShell>
  );
}

export default function ExamineePortalPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm">Loading examinee workspace…</div>}>
      <ExamineePortalContent />
    </Suspense>
  );
}
