"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { Award, CalendarClock, CheckCircle2, FileText, Search, ShieldAlert, ShieldCheck, Users } from "lucide-react";
import { useApp } from "@/shared/components/AppContext";
import { useToast } from "@/components/ToastProvider";
import { DashboardShell } from "@/components/DashboardShell";
import { DashboardSkeleton } from "@/components/Skeleton";
import { DonutRingChart, StatusBarChart } from "@/components/AnalyticsCharts";
import { apiRequest, ApiClientError } from "@/shared/lib/api";

type ScribeTab = "overview" | "analytics" | "invitations";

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
  assignments: Array<{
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
  }>;
}

function ScribePortalContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { lang, user, authLoading } = useApp();
  const { pushToast } = useToast();
  const isBn = lang === "bn";
  const rawTab = searchParams?.get("tab");
  const tab: ScribeTab =
    rawTab === "analytics" || rawTab === "invitations" || rawTab === "overview"
      ? rawTab
      : "overview";
  const setTab = useCallback(
    (next: ScribeTab) => {
      router.replace(`/scribe?tab=${next}`, { scroll: false });
    },
    [router],
  );
  const [data, setData] = useState<ScribeDashboardDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "NOMINATED" | "ACCEPTED" | "WITHDRAWN">("ALL");

  const load = useCallback(async () => {
    try {
      const res = await apiRequest<ScribeDashboardDto>("/api/v1/scribe/assignments");
      setData(res);
    } catch (e) {
      pushToast(e instanceof ApiClientError ? e.message : "Failed to load assignments", "error");
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    if (user) void load();
    else if (!authLoading) setLoading(false);
  }, [user, authLoading, load]);

  const act = async (path: string, body?: object, msg?: string) => {
    try {
      await apiRequest(path, { method: "POST", body: body ? JSON.stringify(body) : undefined });
      pushToast(msg ?? "Updated successfully.", "success");
      await load();
    } catch (e) {
      pushToast(e instanceof ApiClientError ? e.message : "Action failed", "error");
    }
  };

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
          <Link href="/login" className="btn-primary mt-5">{isBn ? "ডেমো লগইন" : "Go to Login"}</Link>
        </div>
      </DashboardShell>
    );
  }

  const assignments = data?.assignments ?? [];
  const pendingCount = assignments.filter((a) => a.status === "NOMINATED").length;
  const acceptedCount = assignments.filter((a) => a.status === "ACCEPTED" || a.status === "APPROVED").length;
  const withdrawnCount = assignments.filter((a) => a.status === "WITHDRAWN").length;

  const filteredAssignments = assignments.filter((a) => {
    const q = query.trim().toLowerCase();
    const okQ =
      !q ||
      a.examName.toLowerCase().includes(q) ||
      a.subject.toLowerCase().includes(q) ||
      a.centreName.toLowerCase().includes(q);
    return okQ && (statusFilter === "ALL" || a.status === statusFilter);
  });

  const tabTitles: Record<ScribeTab, { bn: string; en: string }> = {
    overview: { bn: "ওভারভিউ", en: "Overview" },
    analytics: { bn: "অ্যানালিটিক্স", en: "Analytics" },
    invitations: { bn: "আমন্ত্রণ", en: "Invitations" },
  };

  return (
    <DashboardShell
      title={isBn ? tabTitles[tab].bn : tabTitles[tab].en}
      subtitle={
        data?.profile
          ? `Class ${data.profile.gradeLevel} • ${data.profile.serviceArea}`
          : undefined
      }
    >
      <div className="space-y-6">
        {user.role !== "SCRIBE" && user.role !== "ADMIN" && (
          <div className="saas-card flex flex-wrap items-center justify-between gap-3 border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] p-4 text-sm">
            <span>{isBn ? "এটি শ্রুতিলিপিকারদের ড্যাশবোর্ড।" : "This is the scribe workspace."}</span>
            <Link href={user.role === "EXAMINEE" ? "/examinee" : "/authority"} className="btn-primary px-4 py-1.5 text-xs">
              {isBn ? "আমার ড্যাশবোর্ড" : "My Dashboard"}
            </Link>
          </div>
        )}

        {/* Single Clean 4-Card KPI Row (no duplicate rows) */}
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label={isBn ? "সারসংক্ষেপ" : "Summary"}>
          <div className="saas-card p-5">
            <div className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">{isBn ? "যোগ্যতা" : "Level"}</div>
            <div className="mt-2 text-2xl font-bold text-[var(--color-brand-primary)]">
              {data?.profile ? `Class ${data.profile.gradeLevel}` : "—"}
            </div>
          </div>
          <div className="saas-card p-5">
            <div className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">{isBn ? "আমন্ত্রণ" : "Invitations"}</div>
            <div className="mt-2 text-2xl font-bold">{assignments.length}</div>
          </div>
          <div className="saas-card p-5">
            <div className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">{isBn ? "গৃহীত" : "Accepted"}</div>
            <div className="mt-2 text-2xl font-bold text-[var(--color-success)]">{acceptedCount}</div>
          </div>
          <div className="saas-card p-5">
            <div className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">{isBn ? "নির্ভরযোগ্যতা" : "Reliability"}</div>
            <div className="mt-2 text-2xl font-bold text-[var(--color-brand-primary)]">
              {data?.profile ? `${data.profile.reliabilityScore}%` : "—"}
            </div>
          </div>
        </section>

        {/* OVERVIEW TAB */}
        {tab === "overview" && (
          <div className="space-y-6">
            {/* Quick Scribe Actions */}
            <section className="grid gap-3 sm:grid-cols-3">
              <Link href="/support" className="saas-card flex items-center gap-3 p-4 transition hover:border-[var(--color-brand-primary)]">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--color-success-bg)] text-[var(--color-brand-primary)]">
                  <CalendarClock className="h-5 w-5" />
                </span>
                <div>
                  <div className="text-sm font-bold">{isBn ? "উপলব্ধতা" : "Availability"}</div>
                  <div className="text-[11px] text-[var(--color-text-muted)]">{isBn ? "সময়সূচি সেট করুন" : "Set free schedule"}</div>
                </div>
              </Link>
              <Link href="/features?tool=certificate" className="saas-card flex items-center gap-3 p-4 transition hover:border-[var(--color-brand-primary)]">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--color-warning-bg)] text-[var(--color-warning)]">
                  <Award className="h-5 w-5" />
                </span>
                <div>
                  <div className="text-sm font-bold">{isBn ? "ECA সনদ" : "ECA Certificate"}</div>
                  <div className="text-[11px] text-[var(--color-text-muted)]">{isBn ? "প্রিন্ট / PDF প্রিভিউ" : "Print / PDF preview"}</div>
                </div>
              </Link>
              <Link href="/features?tool=notice" className="saas-card flex items-center gap-3 p-4 transition hover:border-[var(--color-brand-primary)]">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--color-success-bg)] text-[var(--color-brand-primary)]">
                  <FileText className="h-5 w-5" />
                </span>
                <div>
                  <div className="text-sm font-bold">{isBn ? "পরীক্ষার নোটিশ" : "Exam Notices"}</div>
                  <div className="text-[11px] text-[var(--color-text-muted)]">{isBn ? "সর্বশেষ নির্দেশনা" : "Latest updates"}</div>
                </div>
              </Link>
            </section>

            {data?.profile ? (
              <section className="saas-card flex flex-wrap items-center justify-between gap-4 p-5">
                <div className="flex flex-wrap items-center gap-6 text-sm">
                  <div>
                    <div className="text-[11px] font-semibold uppercase text-[var(--color-text-muted)]">{isBn ? "প্রতিষ্ঠান" : "Institution"}</div>
                    <div className="mt-0.5 font-semibold">{data.profile.institution}</div>
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold uppercase text-[var(--color-text-muted)]">{isBn ? "ভাষা" : "Languages"}</div>
                    <div className="mt-0.5 font-semibold">{data.profile.languages}</div>
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold uppercase text-[var(--color-text-muted)]">{isBn ? "যাচাই" : "Status"}</div>
                    <div className="mt-0.5 inline-flex items-center gap-1.5 font-semibold text-[var(--color-success)]">
                      <ShieldCheck className="h-4 w-4" />
                      {data.profile.verificationStatus}
                    </div>
                  </div>
                </div>
                <Link href="/support" className="btn-secondary px-4 py-2 text-xs">
                  <CalendarClock className="h-3.5 w-3.5" />
                  <span>{isBn ? "সময়সূচি" : "Availability"}</span>
                </Link>
              </section>
            ) : (
              <section className="saas-card p-8 text-center">
                <Users className="mx-auto h-9 w-9 text-[var(--color-brand-primary)]" aria-hidden="true" />
                <h2 className="mt-3 text-lg font-bold">{isBn ? "শ্রুতিলিপিকার প্রোফাইল নেই" : "No scribe profile found"}</h2>
                <Link href="/support" className="btn-primary mt-5">{isBn ? "সময়সূচি ও সহায়তা" : "Availability & support"}</Link>
              </section>
            )}

            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold">{isBn ? "সাম্প্রতিক আমন্ত্রণ" : "Recent Invitations"}</h2>
                <button type="button" onClick={() => setTab("invitations")} className="text-link text-xs">
                  {isBn ? "সব দেখুন →" : "View all →"}
                </button>
              </div>
              {assignments.length === 0 ? (
                <div className="saas-card p-8 text-center text-sm text-[var(--color-text-muted)]">
                  {isBn ? "কোনো আমন্ত্রণ নেই।" : "No invitations yet."}
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {assignments.slice(0, 4).map((a) => (
                    <div key={a.matchId} className="saas-card flex flex-col justify-between gap-4 p-5">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className={`status-badge ${a.slotType === "PRIMARY" ? "status-success" : "status-warning"}`}>
                            {a.slotType}
                          </span>
                          <span className="text-xs font-semibold text-[var(--color-text-muted)]">{a.status}</span>
                        </div>
                        <h3 className="mt-2.5 text-base font-bold">{a.subject}</h3>
                        <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">{a.centreName}</p>
                        <div className="mt-2 text-xs text-[var(--color-text-muted)]">
                          {a.durationMinutes}m + {a.extraTimeMinutes}m extra
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {a.status === "NOMINATED" && (
                          <button type="button" onClick={() => void act(`/api/v1/matches/${a.matchId}/accept`, undefined, "Assignment accepted.")} className="btn-primary px-3.5 py-1.5 text-xs">
                            <CheckCircle2 className="h-3.5 w-3.5" /> {isBn ? "গ্রহণ করুন" : "Accept"}
                          </button>
                        )}
                        {a.status !== "WITHDRAWN" && a.status !== "REJECTED" && (
                          <button
                            type="button"
                            onClick={() => void act(`/api/v1/matches/${a.matchId}/withdraw`, { reason: "Unavailable (scribe portal)" }, "Withdrawn & backup promotion checked.")}
                            className="rounded-lg border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] px-3.5 py-1.5 text-xs font-semibold text-[var(--color-danger)]"
                          >
                            {isBn ? "প্রত্যাহার" : "Withdraw"}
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

        {/* ANALYTICS TAB */}
        {tab === "analytics" && (
          <section className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <DonutRingChart
                title={isBn ? "নির্ভরযোগ্যতা স্কোর" : "Reliability Score"}
                centerValue={`${data?.profile?.reliabilityScore ?? 0}%`}
                centerLabel={isBn ? "স্কোর" : "Score"}
                segments={[
                  { label: isBn ? "নির্ভরযোগ্য" : "Reliable", value: data?.profile?.reliabilityScore ?? 0, color: "var(--color-success)" },
                  { label: isBn ? "বাকি" : "Remaining", value: Math.max(0, 100 - (data?.profile?.reliabilityScore ?? 0)), color: "var(--color-bg-elevated)" },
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
        )}

        {/* INVITATIONS TAB */}
        {tab === "invitations" && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative w-full max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[var(--color-text-muted)]" />
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={isBn ? "পরীক্ষা বা কেন্দ্র খুঁজুন..." : "Search exam or centre..."} className="input-field py-1.5 pl-8 text-xs" />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(["ALL", "NOMINATED", "ACCEPTED", "WITHDRAWN"] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      statusFilter === st ? "bg-[var(--color-brand-primary)] text-[var(--color-brand-primary-text)]" : "border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-text-secondary)]"
                    }`}
                  >
                    {st === "ALL" ? "All" : st}
                  </button>
                ))}
              </div>
            </div>

            {filteredAssignments.length === 0 ? (
              <div className="saas-card p-10 text-center text-sm text-[var(--color-text-muted)]">
                {isBn ? "কোনো আমন্ত্রণ পাওয়া যায়নি।" : "No matching invitations."}
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {filteredAssignments.map((a) => (
                  <div key={a.matchId} className="saas-card p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`status-badge ${a.slotType === "PRIMARY" ? "status-success" : "status-warning"}`}>
                        {a.slotType}
                      </span>
                      <span className="text-xs font-semibold text-[var(--color-text-muted)]">{a.status}</span>
                    </div>
                    <h3 className="mt-2.5 text-base font-bold">{a.examName}</h3>
                    <p className="text-xs text-[var(--color-text-secondary)]">
                      {a.subject} • {a.centreName}
                    </p>
                    <div className="mt-2 text-xs text-[var(--color-text-muted)]">
                      {a.durationMinutes}m + {a.extraTimeMinutes}m extra
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <span className={`status-badge ${a.safeguardingCleared ? "status-success" : "status-warning"}`}>
                        {a.safeguardingCleared ? "Consent Cleared" : "Consent Pending"}
                      </span>
                      <span className="status-badge border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)]">
                        {a.authorityDecision}
                      </span>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {a.status === "NOMINATED" && (
                        <button type="button" onClick={() => void act(`/api/v1/matches/${a.matchId}/accept`, undefined, "Assignment accepted.")} className="btn-primary px-3.5 py-1.5 text-xs">
                          <CheckCircle2 className="h-3.5 w-3.5" /> {isBn ? "গ্রহণ করুন" : "Accept"}
                        </button>
                      )}
                      {a.status !== "WITHDRAWN" && a.status !== "REJECTED" && (
                        <button
                          type="button"
                          onClick={() => void act(`/api/v1/matches/${a.matchId}/withdraw`, { reason: "Unavailable (scribe portal)" }, "Withdrawn & backup promotion checked.")}
                          className="rounded-lg border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] px-3.5 py-1.5 text-xs font-semibold text-[var(--color-danger)]"
                        >
                          {isBn ? "প্রত্যাহার" : "Withdraw"}
                        </button>
                      )}
                    </div>
                  </div>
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
