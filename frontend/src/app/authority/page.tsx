"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Bell,
  CheckCircle2,
  ClipboardList,
  Eye,
  EyeOff,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { useApp } from "@/shared/components/AppContext";
import { useToast } from "@/components/ToastProvider";
import { DashboardShell } from "@/components/DashboardShell";
import { DashboardSkeleton } from "@/components/Skeleton";
import { apiRequest, ApiClientError } from "@/shared/lib/api";

interface AuthorityDashboardDto {
  summary: {
    totalRequests: number;
    pendingReview: number;
    approved: number;
    centresNotified: number;
  };
  requests: Array<{
    id: string;
    examName: string;
    examLevel: string;
    subject: string;
    examineeName: string;
    centreName: string;
    durationMinutes: number;
    extraTimeMinutes: number;
    status: string;
    policyVersion: string;
    centreNotified: boolean;
    matches: Array<{
      id: string;
      slotType: string;
      scribeName: string;
      status: string;
      safeguardingCleared: boolean;
      authorityDecision: string;
      authorityReason: string;
    }>;
  }>;
  auditLogs: Array<{
    id: string;
    action: string;
    actorEmail: string;
    resourceType: string;
    details: string;
    createdAt: string;
  }>;
}

export default function AuthorityDashboardPage() {
  const { lang, user, authLoading } = useApp();
  const { pushToast } = useToast();
  const isBn = lang === "bn";

  const [data, setData] = useState<AuthorityDashboardDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [blindMode, setBlindMode] = useState(false);
  const [modalTarget, setModalTarget] = useState<{ matchId: string; decision: "APPROVED" | "REJECTED"; label: string } | null>(null);
  const [reason, setReason] = useState("Policy 2025 Class 8 qualification verified; safeguarding noted.");

  const load = useCallback(async () => {
    try {
      const res = await apiRequest<AuthorityDashboardDto>("/api/v1/authority/dashboard");
      setData(res);
    } catch (e) {
      pushToast(e instanceof ApiClientError ? e.message : "Authority access required.", "error");
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    if (user && (user.role === "AUTHORITY" || user.role === "ADMIN")) void load();
    else if (!authLoading) setLoading(false);
  }, [user, authLoading, load]);

  const confirmDecision = async () => {
    if (!modalTarget || !reason.trim()) return;
    try {
      await apiRequest(`/api/v1/authority/matches/${modalTarget.matchId}/decision`, {
        method: "POST",
        body: JSON.stringify({ decision: modalTarget.decision, reason: reason.trim() }),
      });
      pushToast(`Authority decision recorded: ${modalTarget.decision}`, "success");
      setModalTarget(null);
      await load();
    } catch (e) {
      pushToast(e instanceof ApiClientError ? e.message : "Decision failed", "error");
    }
  };

  const notifyCentre = async (requestId: string) => {
    try {
      const res = await apiRequest<{ simulatedNotice: string }>(
        `/api/v1/authority/requests/${requestId}/notify-centre`,
        { method: "POST" }
      );
      pushToast(res.simulatedNotice, "success");
      await load();
    } catch (e) {
      pushToast(e instanceof ApiClientError ? e.message : "Failed to notify centre", "error");
    }
  };

  if (authLoading || loading) {
    return (
      <DashboardShell title={isBn ? "কর্তৃপক্ষ ড্যাশবোর্ড" : "Authority Dashboard"}>
        <DashboardSkeleton />
      </DashboardShell>
    );
  }

  if (!user || (user.role !== "AUTHORITY" && user.role !== "ADMIN")) {
    return (
      <DashboardShell title={isBn ? "কর্তৃপক্ষ ড্যাশবোর্ড" : "Authority Dashboard"}>
        <div className="saas-card mx-auto max-w-lg p-8 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-[var(--color-warning)]" />
          <h2 className="mt-4 text-xl font-bold">{isBn ? "কর্তৃপক্ষ অ্যাক্সেস প্রয়োজন" : "Authority Role Required"}</h2>
          <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
            {isBn ? "অনুমোদন প্যানেল দেখতে authority@shrutisathi.demo দিয়ে লগইন করুন।" : "Sign in with the Authority demo account to review nominations."}
          </p>
          <Link href="/login" className="btn-primary mt-5">{isBn ? "ডেমো লগইন" : "Go to Login"}</Link>
        </div>
      </DashboardShell>
    );
  }

  const total = Math.max(1, data?.summary.totalRequests ?? 1);

  return (
    <DashboardShell
      title={isBn ? "কর্তৃপক্ষ ড্যাশবোর্ড" : "Authority Console"}
      subtitle={isBn ? "মানবিক যাচাই, ব্লাইন্ড রিভিউ ও অপরিবর্তনীয় অডিট ট্রেইল" : "Human verification, Blind Review & immutable audit trail"}
    >
      {data && (
        <>
          {/* Blind Review Mode Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="status-badge status-success">
              <ShieldCheck className="h-3.5 w-3.5" />
              {isBn ? "AI কখনো অনুমোদন দেয় না — চূড়ান্ত সিদ্ধান্ত মানুষের" : "Human-in-the-loop Approvals Active"}
            </span>
            <button
              type="button"
              onClick={() => setBlindMode(!blindMode)}
              aria-pressed={blindMode}
              className={`btn-secondary text-xs ${blindMode ? "border-[var(--color-brand-primary)] text-[var(--color-brand-primary)]" : ""}`}
            >
              {blindMode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              <span>{blindMode ? "Blind Review: ON (PII Hidden)" : "Enable Blind Review Mode"}</span>
            </button>
          </div>

          {/* KPI Bento Grid */}
          <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="saas-card p-5">
              <div className="text-xs font-semibold uppercase text-[var(--color-text-muted)]">Total Requests</div>
              <div className="mt-1.5 text-3xl font-bold">{data.summary.totalRequests}</div>
            </div>
            <div className="saas-card p-5">
              <div className="text-xs font-semibold uppercase text-[var(--color-text-muted)]">Pending Review</div>
              <div className="mt-1.5 text-3xl font-bold text-[var(--color-warning)]">{data.summary.pendingReview}</div>
            </div>
            <div className="saas-card p-5">
              <div className="text-xs font-semibold uppercase text-[var(--color-text-muted)]">Approved</div>
              <div className="mt-1.5 text-3xl font-bold text-[var(--color-success)]">{data.summary.approved}</div>
            </div>
            <div className="saas-card p-5">
              <div className="text-xs font-semibold uppercase text-[var(--color-text-muted)]">Centres Notified</div>
              <div className="mt-1.5 text-3xl font-bold text-[var(--color-brand-primary)]">{data.summary.centresNotified}</div>
            </div>
          </section>

          {/* Lightweight Impact Analytics Visual Bar Chart */}
          <section className="saas-card p-5">
            <h2 className="text-sm font-bold">{isBn ? "অপারেশনাল ওভারভিউ (সিন্থেটিক ডেটা)" : "Operational Breakdown (Synthetic Demo Metrics)"}</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div>
                <div className="flex justify-between text-xs"><span>Approved</span><span className="font-bold">{Math.round((data.summary.approved / total) * 100)}%</span></div>
                <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-[var(--color-bg-elevated)]">
                  <div className="h-full rounded-full bg-[var(--color-success)]" style={{ width: `${Math.round((data.summary.approved / total) * 100)}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs"><span>Pending Review</span><span className="font-bold">{Math.round((data.summary.pendingReview / total) * 100)}%</span></div>
                <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-[var(--color-bg-elevated)]">
                  <div className="h-full rounded-full bg-[var(--color-warning)]" style={{ width: `${Math.round((data.summary.pendingReview / total) * 100)}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs"><span>Centres Notified</span><span className="font-bold">{Math.round((data.summary.centresNotified / total) * 100)}%</span></div>
                <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-[var(--color-bg-elevated)]">
                  <div className="h-full rounded-full bg-[var(--color-brand-primary)]" style={{ width: `${Math.round((data.summary.centresNotified / total) * 100)}%` }} />
                </div>
              </div>
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Review Queue */}
            <div className="space-y-4 lg:col-span-8">
              {data.requests.map((r, idx) => (
                <section key={r.id} className="saas-card p-6">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-bold">{r.examName}</h2>
                      <p className="text-sm text-[var(--color-text-secondary)]">
                        {blindMode ? `Candidate #${idx + 1} (Redacted — Blind Review)` : r.examineeName} • {r.subject} • {r.centreName}
                      </p>
                      <div className="mt-1 text-xs text-[var(--color-text-muted)]">
                        Policy {r.policyVersion} • {r.durationMinutes}m + {r.extraTimeMinutes}m extra
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className="status-badge status-warning">{r.status}</span>
                      <button type="button" onClick={() => void notifyCentre(r.id)} className="btn-secondary px-3 py-1 text-xs">
                        <Bell className="h-3.5 w-3.5" />
                        <span>{r.centreNotified ? "Centre Notified ✓" : "Notify Centre"}</span>
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {r.matches.map((m) => (
                      <div key={m.id} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-4">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[var(--color-brand-primary)]">{m.slotType}</span>
                          <span className="text-xs text-[var(--color-text-muted)]">{m.status}</span>
                        </div>
                        <div className="mt-1 font-semibold">
                          {blindMode ? `Verified Scribe (${m.slotType})` : m.scribeName}
                        </div>
                        <div className="mt-1 text-xs text-[var(--color-text-muted)]">
                          Decision: <strong>{m.authorityDecision}</strong>
                          {m.authorityReason ? ` • ${m.authorityReason}` : ""}
                        </div>
                        <div className="mt-3 flex gap-2">
                          <button
                            type="button"
                            onClick={() => setModalTarget({ matchId: m.id, decision: "APPROVED", label: m.scribeName })}
                            className="inline-flex items-center gap-1 rounded-lg bg-[var(--color-success)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => setModalTarget({ matchId: m.id, decision: "REJECTED", label: m.scribeName })}
                            className="inline-flex items-center gap-1 rounded-lg bg-[var(--color-danger)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>

            {/* Immutable Audit Log */}
            <aside className="saas-card p-5 lg:col-span-4">
              <h2 className="flex items-center gap-2 text-base font-bold">
                <ClipboardList className="h-5 w-5 text-[var(--color-brand-primary)]" />
                <span>{isBn ? "অপরিবর্তনীয় অডিট ট্রেইল" : "Immutable Audit Trail"}</span>
              </h2>
              <ul className="mt-4 space-y-2.5 text-xs">
                {data.auditLogs.map((l) => (
                  <li key={l.id} className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-2.5">
                    <div className="font-bold text-[var(--color-brand-primary)]">{l.action}</div>
                    <p className="mt-0.5 text-[var(--color-text-secondary)]">{l.details}</p>
                    <div className="mt-1 text-[10px] text-[var(--color-text-muted)]">{l.actorEmail}</div>
                  </li>
                ))}
              </ul>
            </aside>
          </div>
        </>
      )}

      {/* Mandatory Reason Modal */}
      {modalTarget && (
        <div role="dialog" aria-modal="true" aria-labelledby="decision-modal-title" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="saas-card w-full max-w-md p-6">
            <h3 id="decision-modal-title" className="text-lg font-bold">
              Confirm {modalTarget.decision} Decision
            </h3>
            <p className="mt-1 text-xs text-[var(--color-text-muted)]">
              Record a clear reason for audit trail accountability.
            </p>
            <label htmlFor="modal-reason" className="mt-4 mb-1 block text-xs font-semibold">
              Mandatory Reason
            </label>
            <textarea
              id="modal-reason"
              rows={3}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="input-field"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setModalTarget(null)} className="btn-secondary text-xs">
                Cancel
              </button>
              <button type="button" onClick={() => void confirmDecision()} className="btn-primary text-xs">
                Submit {modalTarget.decision}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
