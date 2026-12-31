"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import {
  Award,
  Bell,
  CalendarClock,
  CheckCircle2,
  Clock,
  LifeBuoy,
  MapPin,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
  Volume2,
  XCircle,
} from "lucide-react";
import { useApp } from "@/shared/components/AppContext";
import { useToast } from "@/components/ToastProvider";
import { DashboardShell } from "@/components/DashboardShell";
import { DashboardSkeleton } from "@/components/Skeleton";
import { DonutRingChart, StatusBarChart } from "@/components/AnalyticsCharts";
import { apiRequest, ApiClientError } from "@/shared/lib/api";

type ScribeTab = "overview" | "analytics" | "invitations" | "notices";

interface AssignmentDto {
  matchId: string;
  examName: string;
  examLevel: string;
  subject: string;
  centreName: string;
  examStartsAt: string;
  durationMinutes: number;
  extraTimeMinutes: number;
  slotType: string;
  status: string;
  safeguardingRequired: boolean;
  safeguardingCleared: boolean;
  chaperoneName: string;
  authorityDecision: string;
}

interface ScribeDashboardDto {
  profile?: {
    academicLevel: string;
    gradeLevel: number;
    institution: string;
    serviceArea: string;
    languages: string;
    verificationStatus: string;
    reliabilityScore: number;
    completedExams: number;
  };
  assignments: AssignmentDto[];
}

interface AvailabilityDto {
  from: string | null;
  until: string | null;
}

interface NoticeDto {
  id: string;
  title: string;
  body: string;
  examLevel: string;
  published: boolean;
  createdAt: string;
}

function formatDhaka(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-GB", {
    timeZone: "Asia/Dhaka",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function ScribePortalContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { lang, user, authLoading } = useApp();
  const { pushToast } = useToast();
  const isBn = lang === "bn";

  const rawTab = searchParams?.get("tab");
  const tab: ScribeTab =
    rawTab === "analytics" || rawTab === "invitations" || rawTab === "notices" || rawTab === "overview"
      ? rawTab
      : "overview";

  const setTab = useCallback(
    (next: ScribeTab) => {
      router.replace(`/scribe?tab=${next}`, { scroll: false });
    },
    [router],
  );

  const [data, setData] = useState<ScribeDashboardDto | null>(null);
  const [availability, setAvailability] = useState<AvailabilityDto | null>(null);
  const [notices, setNotices] = useState<NoticeDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "NOMINATED" | "ACCEPTED" | "WITHDRAWN">("ALL");
  const [noticeQuery, setNoticeQuery] = useState("");
  const [noticeLevel, setNoticeLevel] = useState("ALL");

  const load = useCallback(async () => {
    try {
      const [assignRes, availRes, noticeRes] = await Promise.allSettled([
        apiRequest<ScribeDashboardDto>("/api/v1/scribe/assignments"),
        apiRequest<AvailabilityDto>("/api/v1/scribe/availability"),
        apiRequest<NoticeDto[]>("/api/v1/public/notices"),
      ]);
      if (assignRes.status === "fulfilled") {
        setData(assignRes.value);
      } else {
        const err = assignRes.reason;
        pushToast(err instanceof ApiClientError ? err.message : "Failed to load assignments", "error");
      }
      if (availRes.status === "fulfilled") setAvailability(availRes.value);
      if (noticeRes.status === "fulfilled") setNotices(noticeRes.value.filter((n) => n.published));
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    if (user) void load();
    else if (!authLoading) setLoading(false);
  }, [user, authLoading, load]);

  const act = async (matchId: string, path: string, body?: object, msg?: string) => {
    setBusyId(matchId);
    try {
      await apiRequest(path, { method: "POST", body: body ? JSON.stringify(body) : undefined });
      pushToast(msg ?? (isBn ? "আপডেট হয়েছে।" : "Updated successfully."), "success");
      await load();
    } catch (e) {
      const apiErr = e instanceof ApiClientError ? e : null;
      if (user?.demoAccount && apiErr && (apiErr.status === 409 || apiErr.status === 403)) {
        const nextStatus = path.endsWith("/accept") ? "ACCEPTED" : "WITHDRAWN";
        setData((prev) =>
          prev
            ? {
                ...prev,
                assignments: prev.assignments.map((a) => (a.matchId === matchId ? { ...a, status: nextStatus } : a)),
              }
            : prev,
        );
        pushToast(
          isBn
            ? `ডেমো প্রিভিউ: ${nextStatus} আপডেট হয়েছে (রিফ্রেশে আগের অবস্থায় ফিরবে)।`
            : `Demo preview: marked ${nextStatus} (resets on refresh).`,
          "info",
        );
        return;
      }
      pushToast(apiErr ? apiErr.message : "Action failed", "error");
    } finally {
      setBusyId(null);
    }
  };

  const assignments = useMemo(() => data?.assignments ?? [], [data]);
  const pendingCount = assignments.filter((a) => a.status === "NOMINATED").length;
  const acceptedCount = assignments.filter((a) => a.status === "ACCEPTED" || a.status === "APPROVED").length;
  const withdrawnCount = assignments.filter((a) => a.status === "WITHDRAWN").length;
  const primaryCount = assignments.filter((a) => a.slotType === "PRIMARY").length;
  const backupCount = assignments.filter((a) => a.slotType === "BACKUP").length;
  const clearedCount = assignments.filter((a) => a.safeguardingCleared).length;
  const approvedCount = assignments.filter((a) => a.authorityDecision === "APPROVED").length;
  const totalMinutes = assignments.reduce((acc, a) => acc + (a.durationMinutes || 0) + (a.extraTimeMinutes || 0), 0);
  const reliability = data?.profile?.reliabilityScore ?? 0;

  const filteredAssignments = useMemo(() => {
    const q = query.trim().toLowerCase();
    return assignments.filter((a) => {
      const okQ =
        !q ||
        a.examName.toLowerCase().includes(q) ||
        a.subject.toLowerCase().includes(q) ||
        a.centreName.toLowerCase().includes(q);
      return okQ && (statusFilter === "ALL" || a.status === statusFilter);
    });
  }, [assignments, query, statusFilter]);

  const filteredNotices = useMemo(() => {
    const q = noticeQuery.trim().toLowerCase();
    return notices.filter((n) => {
      const okLevel = noticeLevel === "ALL" || n.examLevel === "ALL" || n.examLevel === noticeLevel;
      const okQ = !q || n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q);
      return okLevel && okQ;
    });
  }, [notices, noticeQuery, noticeLevel]);

  if (authLoading || loading) {
    return (
      <DashboardShell title={isBn ? "শ্রুতিলিপিকার ড্যাশবোর্ড" : "Scribe Dashboard"}>
        <DashboardSkeleton />
      </DashboardShell>
    );
  }

  if (!user) {
    return (
      <DashboardShell title={isBn ? "শ্রুতিলিপিকার ড্যাশবোর্ড" : "Scribe Dashboard"}>
        <div className="saas-card mx-auto max-w-lg p-8 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-[var(--color-warning)]" />
          <h2 className="mt-4 text-xl font-bold">{isBn ? "লগইন প্রয়োজন" : "Sign in Required"}</h2>
          <Link href="/login" className="btn-primary mt-5">{isBn ? "লগইন করুন" : "Go to Login"}</Link>
        </div>
      </DashboardShell>
    );
  }

  const tabTitles: Record<ScribeTab, { bn: string; en: string }> = {
    overview: { bn: "শ্রুতিলিপিকার ওভারভিউ", en: "Scribe Overview" },
    invitations: { bn: "পরীক্ষার আমন্ত্রণ", en: "Invitations" },
    analytics: { bn: "অ্যানালিটিক্স", en: "Analytics" },
    notices: { bn: "পরীক্ষার নোটিশ", en: "Exam Notices" },
  };

  const renderAssignmentCard = (a: AssignmentDto, wide = false) => {
    const isBusy = busyId === a.matchId;
    return (
      <article
        key={a.matchId}
        className={`saas-card p-5 transition hover:border-[var(--color-brand-primary)] ${
          wide ? "grid gap-5 md:grid-cols-12 md:items-center" : "flex h-full flex-col justify-between gap-4"
        }`}
      >
        <div className={wide ? "space-y-2 md:col-span-7" : "space-y-2"}>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`status-badge ${a.slotType === "PRIMARY" ? "status-success" : "status-warning"}`}>
              {a.slotType}
            </span>
            <span className="status-badge border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)]">
              {a.examLevel}
            </span>
            <span className={`status-badge ${a.status === "WITHDRAWN" ? "status-danger" : a.status === "ACCEPTED" || a.status === "APPROVED" ? "status-success" : "status-warning"}`}>
              {a.status}
            </span>
          </div>
          <h3 className="text-base font-bold text-[var(--color-text-primary)]">{a.examName}</h3>
          <p className="text-sm font-medium text-[var(--color-text-secondary)]">{a.subject}</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--color-text-muted)]">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" /> {a.centreName}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" /> {formatDhaka(a.examStartsAt)} (Dhaka)
            </span>
          </div>
          <div className="text-xs font-semibold text-[var(--color-text-secondary)]">
            {a.durationMinutes}m + {a.extraTimeMinutes}m {isBn ? "অতিরিক্ত সময়" : "extra"} = {a.durationMinutes + a.extraTimeMinutes}m
          </div>
        </div>

        <div className={wide ? "flex flex-col justify-between gap-4 border-t border-[var(--color-border)] pt-4 md:col-span-5 md:border-l md:border-t-0 md:pl-5 md:pt-0" : "space-y-3 border-t border-[var(--color-border)] pt-3"}>
          <div className="flex flex-wrap gap-2">
            <span className={`status-badge ${a.safeguardingCleared ? "status-success" : "status-warning"}`}>
              {a.safeguardingCleared
                ? isBn ? "সম্মতি নিশ্চিত" : "Consent Cleared"
                : isBn ? "সম্মতি অপেক্ষমাণ" : "Consent Pending"}
            </span>
            <span className="status-badge border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)]">
              {isBn ? "কর্তৃপক্ষ:" : "Authority:"} {a.authorityDecision}
            </span>
          </div>
          {a.chaperoneName && (
            <p className="text-xs text-[var(--color-text-muted)]">
              {isBn ? "সঙ্গী/অভিভাবক:" : "Chaperone:"} <span className="font-medium text-[var(--color-text-secondary)]">{a.chaperoneName}</span>
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {a.status === "NOMINATED" && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void act(a.matchId, `/api/v1/matches/${a.matchId}/accept`, undefined, isBn ? "আমন্ত্রণ গৃহীত হয়েছে।" : "Assignment accepted.")}
                className="btn-primary px-4 py-2 text-xs disabled:opacity-50"
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> {isBn ? "গ্রহণ করুন" : "Accept"}
              </button>
            )}
            {a.status !== "WITHDRAWN" && a.status !== "REJECTED" && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() =>
                  void act(
                    a.matchId,
                    `/api/v1/matches/${a.matchId}/withdraw`,
                    { reason: "Unavailable (scribe portal)" },
                    isBn ? "প্রত্যাহার করা হয়েছে ও ব্যাকআপ যাচাই হয়েছে।" : "Withdrawn & backup promotion checked.",
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] px-4 py-2 text-xs font-semibold text-[var(--color-danger)] transition hover:opacity-90 disabled:opacity-50"
              >
                <XCircle className="h-3.5 w-3.5" /> {isBn ? "প্রত্যাহার" : "Withdraw"}
              </button>
            )}
            <Link href="/support#reports" className="btn-secondary px-3.5 py-2 text-xs">
              <LifeBuoy className="h-3.5 w-3.5" /> {isBn ? "সহায়তা" : "Report Issue"}
            </Link>
          </div>
        </div>
      </article>
    );
  };

  return (
    <DashboardShell
      title={isBn ? tabTitles[tab].bn : tabTitles[tab].en}
      subtitle={
        data?.profile
          ? `Class ${data.profile.gradeLevel} • ${data.profile.serviceArea} • ${data.profile.verificationStatus}`
          : undefined
      }
    >
      <div className="space-y-6">
        {user.role !== "SCRIBE" && user.role !== "ADMIN" && user.role !== "SUPER_ADMIN" && (
          <div className="saas-card flex flex-wrap items-center justify-between gap-3 border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] p-4 text-sm">
            <span>{isBn ? "এটি শ্রুতিলিপিকারদের ড্যাশবোর্ড।" : "This is the scribe workspace."}</span>
            <Link href={user.role === "EXAMINEE" ? "/examinee" : "/authority"} className="btn-primary px-4 py-1.5 text-xs">
              {isBn ? "আমার ড্যাশবোর্ড" : "My Dashboard"}
            </Link>
          </div>
        )}

        {/* Balanced 4-Card KPI Row */}
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label={isBn ? "সারসংক্ষেপ" : "Summary"}>
          <div className="saas-card p-5">
            <div className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">{isBn ? "যোগ্যতা" : "Eligibility Level"}</div>
            <div className="mt-2 text-2xl font-bold text-[var(--color-brand-primary)]">
              {data?.profile ? `Class ${data.profile.gradeLevel}` : "—"}
            </div>
            <div className="mt-1 text-xs text-[var(--color-text-muted)]">
              {data?.profile?.verificationStatus ?? (isBn ? "অপেক্ষমাণ" : "Pending")}
            </div>
          </div>
          <div className="saas-card p-5">
            <div className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">{isBn ? "আমন্ত্রণ" : "Invitations"}</div>
            <div className="mt-2 text-2xl font-bold">{assignments.length}</div>
            <div className="mt-1 text-xs text-[var(--color-warning)]">
              {pendingCount} {isBn ? "অপেক্ষমাণ" : "pending"}
            </div>
          </div>
          <div className="saas-card p-5">
            <div className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">{isBn ? "গৃহীত" : "Accepted"}</div>
            <div className="mt-2 text-2xl font-bold text-[var(--color-success)]">{acceptedCount}</div>
            <div className="mt-1 text-xs text-[var(--color-text-muted)]">
              {withdrawnCount} {isBn ? "প্রত্যাহার" : "withdrawn"}
            </div>
          </div>
          <div className="saas-card p-5">
            <div className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">{isBn ? "নির্ভরযোগ্যতা" : "Reliability"}</div>
            <div className="mt-2 text-2xl font-bold text-[var(--color-brand-primary)]">
              {data?.profile ? `${reliability}%` : "—"}
            </div>
            <div className="mt-1 text-xs text-[var(--color-text-muted)]">
              {data?.profile?.completedExams ?? 0} {isBn ? "সম্পন্ন পরীক্ষা" : "completed exams"}
            </div>
          </div>
        </section>

        {/* OVERVIEW TAB */}
        {tab === "overview" && (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left: Invitations & Quick Tools */}
            <div className="space-y-5 lg:col-span-7">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold">{isBn ? "সাম্প্রতিক আমন্ত্রণ" : "Active Invitations"}</h2>
                <button type="button" onClick={() => setTab("invitations")} className="text-link text-xs">
                  {isBn ? "সব দেখুন →" : "Manage all →"}
                </button>
              </div>
              {assignments.length === 0 ? (
                <div className="saas-card p-8 text-center text-sm text-[var(--color-text-muted)]">
                  {isBn ? "এই মুহূর্তে কোনো আমন্ত্রণ নেই।" : "No invitations assigned yet."}
                </div>
              ) : (
                <div className="space-y-4">
                  {assignments.slice(0, 3).map((a) => renderAssignmentCard(a, false))}
                </div>
              )}

              {/* Quick Scribe Tools */}
              <div className="grid gap-3 sm:grid-cols-3">
                <Link href="/features?tool=certificate" className="saas-card flex items-center gap-3 p-4 transition hover:border-[var(--color-brand-primary)]">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--color-warning-bg)] text-[var(--color-warning)]">
                    <Award className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold">{isBn ? "ECA সনদ" : "ECA Certificate"}</div>
                    <div className="truncate text-[11px] text-[var(--color-text-muted)]">{isBn ? "প্রিন্ট / PDF" : "Print / PDF"}</div>
                  </div>
                </Link>
                <Link href="/features?tool=pacing" className="saas-card flex items-center gap-3 p-4 transition hover:border-[var(--color-brand-primary)]">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--color-success-bg)] text-[var(--color-brand-primary)]">
                    <Volume2 className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold">{isBn ? "ডিকটেশন গতি" : "Dictation Pace"}</div>
                    <div className="truncate text-[11px] text-[var(--color-text-muted)]">{isBn ? "অনুশীলন" : "Practice"}</div>
                  </div>
                </Link>
                <Link href="/support#reports" className="saas-card flex items-center gap-3 p-4 transition hover:border-[var(--color-brand-primary)]">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--color-success-bg)] text-[var(--color-brand-primary)]">
                    <LifeBuoy className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold">{isBn ? "সাপোর্ট ও রিপোর্ট" : "Support"}</div>
                    <div className="truncate text-[11px] text-[var(--color-text-muted)]">{isBn ? "অভিযোগ/মতামত" : "Issues & feedback"}</div>
                  </div>
                </Link>
              </div>
            </div>

            {/* Right: Profile, Availability, Latest Notices */}
            <div className="space-y-5 lg:col-span-5">
              {data?.profile ? (
                <section className="saas-card space-y-4 p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold">{isBn ? "প্রোফাইল ও যাচাই" : "Profile & Verification"}</h2>
                    <span className="status-badge status-success inline-flex items-center gap-1 text-[10px]">
                      <ShieldCheck className="h-3 w-3" /> {data.profile.verificationStatus}
                    </span>
                  </div>
                  <dl className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <dt className="text-[var(--color-text-muted)]">{isBn ? "প্রতিষ্ঠান" : "Institution"}</dt>
                      <dd className="mt-0.5 font-semibold">{data.profile.institution}</dd>
                    </div>
                    <div>
                      <dt className="text-[var(--color-text-muted)]">{isBn ? "এলাকা" : "Area"}</dt>
                      <dd className="mt-0.5 font-semibold">{data.profile.serviceArea}</dd>
                    </div>
                    <div>
                      <dt className="text-[var(--color-text-muted)]">{isBn ? "ভাষা" : "Languages"}</dt>
                      <dd className="mt-0.5 font-semibold">{data.profile.languages}</dd>
                    </div>
                    <div>
                      <dt className="text-[var(--color-text-muted)]">{isBn ? "শ্রেণি" : "Grade"}</dt>
                      <dd className="mt-0.5 font-semibold">Class {data.profile.gradeLevel}</dd>
                    </div>
                  </dl>
                </section>
              ) : (
                <section className="saas-card p-6 text-center">
                  <Users className="mx-auto h-8 w-8 text-[var(--color-brand-primary)]" />
                  <h2 className="mt-2 text-sm font-bold">{isBn ? "শ্রুতিলিপিকার প্রোফাইল নেই" : "No scribe profile found"}</h2>
                  <Link href="/support" className="btn-primary mt-4 px-4 py-2 text-xs">{isBn ? "সহায়তা" : "Support"}</Link>
                </section>
              )}

              {/* Live Availability Window */}
              <section className="saas-card space-y-3 p-5">
                <div className="flex items-center justify-between">
                  <h2 className="inline-flex items-center gap-1.5 text-sm font-bold">
                    <CalendarClock className="h-4 w-4 text-[var(--color-brand-primary)]" />
                    {isBn ? "উপলব্ধতার সময়সূচি" : "Availability Window"}
                  </h2>
                  <Link href="/support#availability" className="text-link text-xs">
                    {isBn ? "আপডেট →" : "Edit →"}
                  </Link>
                </div>
                {availability?.from && availability?.until ? (
                  <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-3 text-xs space-y-1">
                    <div className="flex justify-between gap-2">
                      <span className="text-[var(--color-text-muted)]">{isBn ? "শুরু" : "From"}</span>
                      <span className="font-semibold">{formatDhaka(availability.from)}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[var(--color-text-muted)]">{isBn ? "শেষ" : "Until"}</span>
                      <span className="font-semibold">{formatDhaka(availability.until)}</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {isBn ? "কোনো সীমা সেট করা হয়নি — সব পরীক্ষার জন্য মুক্ত।" : "No window set — open to eligible exams."}
                  </p>
                )}
              </section>

              {/* Latest Notices Preview */}
              <section className="saas-card space-y-3 p-5">
                <div className="flex items-center justify-between">
                  <h2 className="inline-flex items-center gap-1.5 text-sm font-bold">
                    <Bell className="h-4 w-4 text-[var(--color-warning)]" />
                    {isBn ? "সাম্প্রতিক নোটিশ" : "Latest Notices"}
                  </h2>
                  <button type="button" onClick={() => setTab("notices")} className="text-link text-xs">
                    {isBn ? "সব নোটিশ →" : "All notices →"}
                  </button>
                </div>
                {notices.length === 0 ? (
                  <p className="text-xs text-[var(--color-text-muted)]">{isBn ? "কোনো নোটিশ নেই।" : "No active notices."}</p>
                ) : (
                  <div className="space-y-2.5">
                    {notices.slice(0, 2).map((n) => (
                      <div key={n.id} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[var(--color-text-primary)]">{n.title}</span>
                          <span className="status-badge text-[9px]">{n.examLevel}</span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-[11px] text-[var(--color-text-muted)]">{n.body}</p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        )}

        {/* INVITATIONS TAB */}
        {tab === "invitations" && (
          <section className="space-y-4">
            <div className="saas-card flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="relative w-full max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[var(--color-text-muted)]" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={isBn ? "পরীক্ষা, বিষয় বা কেন্দ্র খুঁজুন..." : "Search exam, subject or centre..."}
                  className="input-field py-1.5 pl-8 text-xs"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(["ALL", "NOMINATED", "ACCEPTED", "WITHDRAWN"] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      statusFilter === st
                        ? "bg-[var(--color-brand-primary)] text-[var(--color-brand-primary-text)]"
                        : "border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-text-secondary)]"
                    }`}
                  >
                    {st === "ALL" ? (isBn ? "সব" : "All") : st}
                  </button>
                ))}
              </div>
            </div>

            {filteredAssignments.length === 0 ? (
              <div className="saas-card p-10 text-center text-sm text-[var(--color-text-muted)]">
                {isBn ? "কোনো আমন্ত্রণ পাওয়া যায়নি।" : "No matching invitations."}
              </div>
            ) : filteredAssignments.length === 1 ? (
              renderAssignmentCard(filteredAssignments[0], true)
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {filteredAssignments.map((a) => renderAssignmentCard(a, false))}
              </div>
            )}

            <div className="saas-card flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
              <span className="text-[var(--color-text-secondary)]">
                {isBn
                  ? "সময়সূচি বদলাতে বা কোনো সমস্যা জানাতে সাপোর্ট ও রিপোর্ট ব্যবহার করুন।"
                  : "Update your schedule or report an assignment issue in Availability & Support."}
              </span>
              <div className="flex gap-2">
                <Link href="/support#availability" className="btn-secondary px-3.5 py-1.5 text-xs">
                  <CalendarClock className="h-3.5 w-3.5" /> {isBn ? "সময়সূচি" : "Availability"}
                </Link>
                <Link href="/support#reports" className="btn-primary px-3.5 py-1.5 text-xs">
                  <LifeBuoy className="h-3.5 w-3.5" /> {isBn ? "রিপোর্ট করুন" : "Support & Reports"}
                </Link>
              </div>
            </div>
          </section>
        )}

        {/* ANALYTICS TAB */}
        {tab === "analytics" && (
          <div className="space-y-6">
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="saas-card p-5">
                <div className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                  {isBn ? "মোট পরীক্ষার সময়" : "Total Assigned Time"}
                </div>
                <div className="mt-2 text-2xl font-bold text-[var(--color-brand-primary)]">{totalMinutes} min</div>
                <div className="mt-1 text-xs text-[var(--color-text-muted)]">
                  {(totalMinutes / 60).toFixed(1)} {isBn ? "ঘণ্টা (অতিরিক্ত সময়সহ)" : "hours incl. extra time"}
                </div>
              </div>
              <div className="saas-card p-5">
                <div className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                  {isBn ? "সম্মতি নিশ্চিত" : "Consent Cleared"}
                </div>
                <div className="mt-2 text-2xl font-bold text-[var(--color-success)]">
                  {clearedCount} / {assignments.length}
                </div>
                <div className="mt-1 text-xs text-[var(--color-text-muted)]">
                  {assignments.length > 0 ? `${Math.round((clearedCount / assignments.length) * 100)}%` : "0%"} {isBn ? "সম্পন্ন" : "cleared"}
                </div>
              </div>
              <div className="saas-card p-5">
                <div className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                  {isBn ? "কর্তৃপক্ষ অনুমোদিত" : "Authority Approved"}
                </div>
                <div className="mt-2 text-2xl font-bold">{approvedCount}</div>
                <div className="mt-1 text-xs text-[var(--color-text-muted)]">
                  {data?.profile?.completedExams ?? 0} {isBn ? "আগে সম্পন্ন" : "previously completed"}
                </div>
              </div>
            </section>

            <section className="grid gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <DonutRingChart
                  title={isBn ? "নির্ভরযোগ্যতা স্কোর" : "Reliability Score"}
                  centerValue={`${reliability}%`}
                  centerLabel={isBn ? "স্কোর" : "Score"}
                  segments={[
                    { label: isBn ? "নির্ভরযোগ্য" : "Reliable", value: reliability, color: "var(--color-success)" },
                    { label: isBn ? "বাকি" : "Gap", value: Math.max(0, 100 - reliability), color: "var(--color-bg-elevated)" },
                  ]}
                />
              </div>
              <div className="lg:col-span-7">
                <StatusBarChart
                  title={isBn ? "আমন্ত্রণের অবস্থা" : "Invitation Status"}
                  data={[
                    { label: isBn ? "মোট" : "Total", value: assignments.length, color: "var(--color-brand-primary)" },
                    { label: isBn ? "অপেক্ষমাণ" : "Pending", value: pendingCount, color: "var(--color-warning)" },
                    { label: isBn ? "গৃহীত" : "Accepted", value: acceptedCount, color: "var(--color-success)" },
                    { label: isBn ? "প্রত্যাহার" : "Withdrawn", value: withdrawnCount, color: "var(--color-danger)" },
                  ]}
                />
              </div>
            </section>

            <section className="grid gap-6 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <StatusBarChart
                  title={isBn ? "দায়িত্বের ধরন (Primary vs Backup)" : "Slot Mix (Primary vs Backup)"}
                  data={[
                    { label: "PRIMARY", value: primaryCount, color: "var(--color-brand-primary)" },
                    { label: "BACKUP", value: backupCount, color: "var(--color-warning)" },
                  ]}
                />
              </div>
              <div className="saas-card flex flex-col justify-between gap-4 p-5 lg:col-span-6">
                <div>
                  <h3 className="text-sm font-bold text-[var(--color-text-primary)]">
                    {isBn ? "প্রস্তুতি ও নিরাপত্তা সূচক" : "Readiness & Safeguarding"}
                  </h3>
                  <div className="mt-4 space-y-4 text-xs">
                    {[
                      {
                        label: isBn ? "অভিভাবকের সম্মতি" : "Guardian Consent Cleared",
                        pct: assignments.length > 0 ? Math.round((clearedCount / assignments.length) * 100) : 0,
                        bar: "bg-[var(--color-success)]",
                      },
                      {
                        label: isBn ? "কর্তৃপক্ষের অনুমোদন" : "Authority Approval",
                        pct: assignments.length > 0 ? Math.round((approvedCount / assignments.length) * 100) : 0,
                        bar: "bg-[var(--color-brand-primary)]",
                      },
                      {
                        label: isBn ? "নির্ভরযোগ্যতা স্কোর" : "Reliability Score",
                        pct: Math.min(100, Math.max(0, reliability)),
                        bar: "bg-[var(--color-warning)]",
                      },
                    ].map((row) => (
                      <div key={row.label}>
                        <div className="mb-1 flex justify-between font-semibold">
                          <span>{row.label}</span>
                          <span>{row.pct}%</span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--color-bg-elevated)]">
                          <div className={`h-full rounded-full ${row.bar}`} style={{ width: `${row.pct}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 border-t border-[var(--color-border)] pt-3">
                  <button type="button" onClick={() => setTab("invitations")} className="btn-secondary px-3.5 py-1.5 text-xs">
                    {isBn ? "আমন্ত্রণ দেখুন" : "View Invitations"}
                  </button>
                  <Link href="/support#availability" className="btn-primary px-3.5 py-1.5 text-xs">
                    {isBn ? "সময়সূচি আপডেট" : "Update Availability"}
                  </Link>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* NOTICES TAB */}
        {tab === "notices" && (
          <section className="space-y-4">
            <div className="saas-card flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="relative w-full max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[var(--color-text-muted)]" />
                <input
                  value={noticeQuery}
                  onChange={(e) => setNoticeQuery(e.target.value)}
                  placeholder={isBn ? "নোটিশ খুঁজুন..." : "Search notices..."}
                  className="input-field py-1.5 pl-8 text-xs"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {["ALL", "SSC", "HSC", "JSC", "UNIVERSITY"].map((lv) => (
                  <button
                    key={lv}
                    type="button"
                    onClick={() => setNoticeLevel(lv)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      noticeLevel === lv
                        ? "bg-[var(--color-brand-primary)] text-[var(--color-brand-primary-text)]"
                        : "border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-text-secondary)]"
                    }`}
                  >
                    {lv}
                  </button>
                ))}
              </div>
            </div>

            {filteredNotices.length === 0 ? (
              <div className="saas-card p-10 text-center text-sm text-[var(--color-text-muted)]">
                {isBn ? "কোনো নোটিশ পাওয়া যায়নি।" : "No matching notices."}
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {filteredNotices.map((n) => (
                  <article key={n.id} className="saas-card flex flex-col justify-between gap-3 p-5">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="status-badge status-success text-[10px]">{n.examLevel}</span>
                        <span className="text-[11px] text-[var(--color-text-muted)]">{formatDhaka(n.createdAt)}</span>
                      </div>
                      <h3 className="mt-2.5 text-sm font-bold text-[var(--color-text-primary)]">{n.title}</h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[var(--color-text-secondary)]">{n.body}</p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </DashboardShell>
  );
}

export default function ScribePortalPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm">Loading scribe workspace…</div>}>
      <ScribePortalContent />
    </Suspense>
  );
}
