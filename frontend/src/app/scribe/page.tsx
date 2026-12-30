"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Search, ShieldAlert, ShieldCheck, Users } from "lucide-react";
import { useApp } from "@/shared/components/AppContext";
import { useToast } from "@/components/ToastProvider";
import { DashboardShell } from "@/components/DashboardShell";
import { DashboardSkeleton } from "@/components/Skeleton";
import { DonutRingChart, StatusBarChart } from "@/components/AnalyticsCharts";
import { RoleFeatureGrid, RoleHero, StatCards } from "@/components/RoleHome";
import { apiRequest, ApiClientError } from "@/shared/lib/api";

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

export default function ScribePortalPage() {
  const { lang, user, authLoading } = useApp();
  const { pushToast } = useToast();
  const isBn = lang === "bn";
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

  return (
    <DashboardShell
      title={isBn ? "শ্রুতিলিপিকার ড্যাশবোর্ড" : "Scribe Dashboard"}
      subtitle={isBn ? "আমন্ত্রণ গ্রহণ/প্রত্যাহার ও সেফগার্ডিং অবস্থা" : "Invitations, conflict checks & safeguarding status"}
    >
      <div id="overview" className="scroll-mt-24 space-y-6">
      <RoleHero
        isBn={isBn}
        name={user.fullName}
        role="SCRIBE"
        subtitleBn="আমন্ত্রণ গ্রহণ করুন, সময়সূচি জানান, পরীক্ষার দিন প্রস্তুত থাকুন।"
        subtitleEn="Accept invitations, set availability, be ready on exam day."
        actions={
          <Link href="/support" className="btn-primary px-4 py-2 text-xs">
            {isBn ? "সময়সূচি ঠিক করুন" : "Set availability"}
          </Link>
        }
      />
      <StatCards
        isBn={isBn}
        stats={[
          { labelBn: "মোট আমন্ত্রণ", labelEn: "Invitations", value: String((data?.assignments ?? []).length) },
          { labelBn: "অপেক্ষমাণ", labelEn: "Pending", value: String((data?.assignments ?? []).filter((a) => a.status === "NOMINATED").length) },
          { labelBn: "গৃহীত", labelEn: "Accepted", value: String((data?.assignments ?? []).filter((a) => a.status === "ACCEPTED" || a.status === "APPROVED").length) },
          { labelBn: "সম্পন্ন পরীক্ষা", labelEn: "Completed exams", value: data?.profile ? String(data.profile.completedExams) : "—", hintBn: data?.profile ? `যাচাই: ${data.profile.verificationStatus}` : undefined, hintEn: data?.profile ? `Verification: ${data.profile.verificationStatus}` : undefined },
        ]}
      />
      {user.role !== "SCRIBE" && user.role !== "ADMIN" && (
        <div className="saas-card flex flex-wrap items-center justify-between gap-3 border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] p-4 text-sm">
          <span>{isBn ? "এটি শ্রুতিলিপিকারদের ড্যাশবোর্ড। আপনার নিজের ড্যাশবোর্ড আলাদা।" : "This is the scribe dashboard. Your own dashboard is separate."}</span>
          <Link href={user.role === "EXAMINEE" ? "/examinee" : "/authority"} className="btn-primary px-4 py-1.5 text-xs">
            {isBn ? "আমার ড্যাশবোর্ড খুলুন" : "Open My Dashboard"}
          </Link>
        </div>
      )}
      {!data?.profile && (
        <section className="saas-card p-8 text-center">
          <Users className="mx-auto h-9 w-9 text-[var(--color-brand-primary)]" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-bold">{isBn ? "শ্রুতিলিপিকার প্রোফাইল পাওয়া যায়নি" : "No scribe profile found"}</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-[var(--color-text-secondary)]">
            {isBn ? "আমন্ত্রণ এলে এখানেই দেখা যাবে। সময়সূচি ঠিক করতে সহায়তা পেজে যান।" : "Invitations will appear here. Set your availability on the support page."}
          </p>
          <Link href="/support" className="btn-primary mt-5">{isBn ? "সময়সূচি ও সহায়তা" : "Availability & support"}</Link>
        </section>
      )}
      {data?.profile && (
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="saas-card p-5">
            <div className="text-xs font-semibold uppercase text-[var(--color-text-muted)]">{isBn ? "যোগ্যতা" : "Qualification"}</div>
            <div className="mt-1.5 text-2xl font-bold text-[var(--color-brand-primary)]">Class {data.profile.gradeLevel}</div>
          </div>
          <div className="saas-card p-5">
            <div className="text-xs font-semibold uppercase text-[var(--color-text-muted)]">{isBn ? "প্রতিষ্ঠান" : "Institution"}</div>
            <div className="mt-1.5 text-sm font-bold">{data.profile.institution}</div>
          </div>
          <div className="saas-card p-5">
            <div className="text-xs font-semibold uppercase text-[var(--color-text-muted)]">{isBn ? "সেবা এলাকা" : "Service Area"}</div>
            <div className="mt-1.5 text-sm font-bold">{data.profile.serviceArea}</div>
          </div>
          <div className="saas-card p-5">
            <div className="text-xs font-semibold uppercase text-[var(--color-text-muted)]">{isBn ? "যাচাই" : "Verification"}</div>
            <div className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-bold text-[var(--color-success)]">
              <ShieldCheck className="h-4 w-4" />
              {data.profile.verificationStatus} ({data.profile.reliabilityScore}%)
            </div>
          </div>
        </section>
      )}

      {/* Scribe Analytics Section */}
      <section id="analytics" className="grid scroll-mt-24 gap-6 lg:grid-cols-12">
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
            title={isBn ? "আমন্ত্রণের অবস্থা" : "Invitation Status Breakdown"}
            data={[
              { label: isBn ? "মোট" : "Total", value: (data?.assignments ?? []).length, color: "var(--color-brand-primary)" },
              { label: isBn ? "অপেক্ষমাণ" : "Pending", value: (data?.assignments ?? []).filter((a) => a.status === "NOMINATED").length, color: "var(--color-warning)" },
              { label: isBn ? "গৃহীত" : "Accepted", value: (data?.assignments ?? []).filter((a) => a.status === "ACCEPTED" || a.status === "APPROVED").length, color: "var(--color-success)" },
              { label: isBn ? "প্রত্যাহার" : "Withdrawn", value: (data?.assignments ?? []).filter((a) => a.status === "WITHDRAWN").length, color: "var(--color-danger)" },
            ]}
          />
        </div>
      </section>

      <section id="invitations" className="scroll-mt-24 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-base font-bold">
            <Users className="h-4 w-4 text-[var(--color-brand-primary)]" />
            <span>{isBn ? "আমন্ত্রণ" : "Invitations"}</span>
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[var(--color-text-muted)]" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={isBn ? "পরীক্ষা বা কেন্দ্র খুঁজুন..." : "Search exam or centre..."} className="input-field py-1.5 pl-8 text-xs" />
            </div>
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

        {(data?.assignments ?? []).filter((a) => {
          const q = query.trim().toLowerCase();
          const okQ = !q || a.examName.toLowerCase().includes(q) || a.subject.toLowerCase().includes(q) || a.centreName.toLowerCase().includes(q);
          return okQ && (statusFilter === "ALL" || a.status === statusFilter);
        }).length === 0 ? (
          <div className="saas-card p-10 text-center text-sm text-[var(--color-text-muted)]">
            {isBn ? "কোনো আমন্ত্রণ পাওয়া যায়নি।" : "No matching invitations."}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {(data?.assignments ?? [])
              .filter((a) => {
                const q = query.trim().toLowerCase();
                const okQ = !q || a.examName.toLowerCase().includes(q) || a.subject.toLowerCase().includes(q) || a.centreName.toLowerCase().includes(q);
                return okQ && (statusFilter === "ALL" || a.status === statusFilter);
              })
              .map((a) => (
              <div key={a.matchId} className="saas-card p-6">
                <div className="flex items-center justify-between gap-2">
                  <span className={`status-badge ${a.slotType === "PRIMARY" ? "status-success" : "status-warning"}`}>
                    {a.slotType}
                  </span>
                  <span className="text-xs font-semibold text-[var(--color-text-muted)]">{a.status}</span>
                </div>
                <h3 className="mt-2.5 text-lg font-bold">{a.examName}</h3>
                <p className="text-sm text-[var(--color-text-secondary)]">
                  {a.subject} • {a.centreName}
                </p>
                <div className="mt-2 text-xs text-[var(--color-text-muted)]">
                  {a.durationMinutes}m + {a.extraTimeMinutes}m extra • Supervisor: {a.chaperoneName}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <span className={`status-badge ${a.safeguardingCleared ? "status-success" : "status-warning"}`}>
                    {a.safeguardingCleared ? "Guardian Consent Cleared" : "Consent Pending"}
                  </span>
                  <span className="status-badge border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)]">
                    Authority: {a.authorityDecision}
                  </span>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {a.status === "NOMINATED" && (
                    <button type="button" onClick={() => void act(`/api/v1/matches/${a.matchId}/accept`, undefined, "Assignment accepted.")} className="btn-primary px-4 py-1.5 text-xs">
                      <CheckCircle2 className="h-3.5 w-3.5" /> {isBn ? "আমন্ত্রণ গ্রহণ করুন" : "Accept Invitation"}
                    </button>
                  )}
                  {a.status !== "WITHDRAWN" && a.status !== "REJECTED" && (
                    <button
                      type="button"
                      onClick={() => void act(`/api/v1/matches/${a.matchId}/withdraw`, { reason: "Unavailable (scribe portal)" }, "Withdrawn & backup promotion checked.")}
                      className="rounded-lg border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] px-4 py-1.5 text-xs font-semibold text-[var(--color-danger)]"
                    >
                      {isBn ? "প্রত্যাখ্যান / প্রত্যাহার" : "Decline / Withdraw"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <RoleFeatureGrid isBn={isBn} role="SCRIBE" />
      </div>
    </DashboardShell>
  );
}
