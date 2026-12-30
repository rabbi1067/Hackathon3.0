"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Bell, CheckCircle2, ClipboardList, ShieldAlert, ShieldCheck, XCircle } from "lucide-react";
import { useApp } from "@/shared/components/AppContext";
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
  const isBn = lang === "bn";
  const [data, setData] = useState<AuthorityDashboardDto | null>(null);
  const [reason, setReason] = useState("Policy 2025 Class 8 qualification verified; safeguarding noted.");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await apiRequest<AuthorityDashboardDto>("/api/v1/authority/dashboard");
      setData(res);
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Authority access required.");
    }
  }, []);

  useEffect(() => {
    if (user && (user.role === "AUTHORITY" || user.role === "ADMIN")) void load();
  }, [user, load]);

  const decide = async (matchId: string, decision: "APPROVED" | "REJECTED") => {
    setError(null);
    setFeedback(null);
    try {
      await apiRequest(`/api/v1/authority/matches/${matchId}/decision`, {
        method: "POST",
        body: JSON.stringify({ decision, reason }),
      });
      setFeedback(`Authority decision recorded: ${decision}`);
      await load();
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Decision failed");
    }
  };

  const notifyCentre = async (requestId: string) => {
    setError(null);
    setFeedback(null);
    try {
      const res = await apiRequest<{ simulatedNotice: string }>(
        `/api/v1/authority/requests/${requestId}/notify-centre`,
        { method: "POST" }
      );
      setFeedback(res.simulatedNotice);
      await load();
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Failed to notify centre");
    }
  };

  if (authLoading) return <div className="py-12 text-center text-sm">Loading...</div>;
  if (!user || (user.role !== "AUTHORITY" && user.role !== "ADMIN")) {
    return (
      <div className="glass-card mx-auto max-w-lg p-8 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-amber-300" />
        <h1 className="mt-4 text-2xl font-bold">{isBn ? "কর্তৃপক্ষ অ্যাক্সেস প্রয়োজন" : "Authority Role Required"}</h1>
        <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
          {isBn ? "অনুমোদন ড্যাশবোর্ড দেখতে authority@shrutisathi.demo দিয়ে লগইন করুন।" : "Sign in with the Authority demo account to approve/reject nominations."}
        </p>
        <Link href="/login" className="btn-primary mt-5">{isBn ? "লগইন পেজে যান" : "Go to Login"}</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-semibold uppercase tracking-wider text-teal-300">
          {isBn ? "পরীক্ষা কর্তৃপক্ষ ড্যাশবোর্ড • HUMAN OVERSIGHT" : "Authority Dashboard • HUMAN OVERSIGHT"}
        </span>
        <h1 className="text-3xl font-bold">{isBn ? "যাচাই, অনুমোদন ও অডিট ট্রেইল" : "Verification, Decisions & Audit Trail"}</h1>
      </div>

      {feedback && <div role="status" className="rounded-xl border border-emerald-400/40 bg-emerald-500/10 p-3 text-sm text-emerald-200">{feedback}</div>}
      {error && <div role="alert" className="rounded-xl border border-red-400/40 bg-red-500/10 p-3 text-sm text-red-200">{error}</div>}

      {data && (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="glass-card p-5">
              <div className="text-xs text-[var(--color-text-muted)]">Total Requests</div>
              <div className="mt-1 text-3xl font-bold">{data.summary.totalRequests}</div>
            </div>
            <div className="glass-card p-5">
              <div className="text-xs text-[var(--color-text-muted)]">Pending Review</div>
              <div className="mt-1 text-3xl font-bold text-amber-300">{data.summary.pendingReview}</div>
            </div>
            <div className="glass-card p-5">
              <div className="text-xs text-[var(--color-text-muted)]">Approved</div>
              <div className="mt-1 text-3xl font-bold text-emerald-300">{data.summary.approved}</div>
            </div>
            <div className="glass-card p-5">
              <div className="text-xs text-[var(--color-text-muted)]">Centres Notified</div>
              <div className="mt-1 text-3xl font-bold text-cyan-300">{data.summary.centresNotified}</div>
            </div>
          </div>

          <div className="glass-card p-5">
            <label htmlFor="auth-reason" className="mb-1.5 block text-sm font-semibold">
              {isBn ? "সিদ্ধান্তের কারণ (অডিট লগে সংরক্ষিত হবে)" : "Decision Reason (recorded in audit trail)"}
            </label>
            <input
              id="auth-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="input-field"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              {data.requests.map((r) => (
                <section key={r.id} className="glass-card p-6">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h2 className="text-xl font-bold">{r.examName}</h2>
                      <p className="text-sm text-[var(--color-text-secondary)]">
                        {r.examineeName} • {r.subject} • {r.centreName}
                      </p>
                      <div className="mt-1 text-xs text-[var(--color-text-muted)]">
                        Policy: {r.policyVersion} • {r.durationMinutes}m + {r.extraTimeMinutes}m extra
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className="rounded-full bg-amber-400/15 px-3 py-0.5 text-xs font-bold text-amber-300">{r.status}</span>
                      <button
                        type="button"
                        onClick={() => void notifyCentre(r.id)}
                        className="btn-secondary px-3 py-1 text-xs"
                      >
                        <Bell className="h-3.5 w-3.5" />
                        <span>{r.centreNotified ? "Centre Notified ✓" : "Notify Exam Centre"}</span>
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {r.matches.map((m) => (
                      <div key={m.id} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-4">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-teal-300">{m.slotType}</span>
                          <span className="text-xs text-[var(--color-text-muted)]">{m.status}</span>
                        </div>
                        <div className="mt-1 font-semibold">{m.scribeName}</div>
                        <div className="mt-1 text-xs text-[var(--color-text-muted)]">
                          Decision: <strong>{m.authorityDecision}</strong>
                          {m.authorityReason ? ` • ${m.authorityReason}` : ""}
                        </div>
                        <div className="mt-3 flex gap-2">
                          <button type="button" onClick={() => void decide(m.id, "APPROVED")} className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-500">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                          </button>
                          <button type="button" onClick={() => void decide(m.id, "REJECTED")} className="inline-flex items-center gap-1 rounded-full bg-red-600/80 px-3 py-1 text-xs font-semibold text-white hover:bg-red-500">
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>

            <aside className="glass-card p-5 lg:col-span-4">
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <ClipboardList className="h-5 w-5 text-violet-300" />
                <span>{isBn ? "সাম্প্রতিক অডিট লগ" : "Recent Audit Log"}</span>
              </h2>
              <ul className="mt-4 space-y-2.5 text-xs">
                {data.auditLogs.map((l) => (
                  <li key={l.id} className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-2.5">
                    <div className="flex items-center justify-between gap-2 font-bold text-teal-300">
                      <span className="truncate">{l.action}</span>
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                    </div>
                    <p className="mt-0.5 text-[var(--color-text-secondary)]">{l.details}</p>
                    <div className="mt-1 text-[10px] text-[var(--color-text-muted)]">{l.actorEmail}</div>
                  </li>
                ))}
              </ul>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
