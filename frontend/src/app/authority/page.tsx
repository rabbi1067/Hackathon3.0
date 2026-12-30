"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import {
  Bell,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Lock,
  Search,
  ShieldAlert,
  Trash2,
  XCircle,
} from "lucide-react";
import { useApp } from "@/shared/components/AppContext";
import { useToast } from "@/components/ToastProvider";
import { DashboardShell } from "@/components/DashboardShell";
import { DashboardSkeleton } from "@/components/Skeleton";
import { apiRequest, ApiClientError } from "@/shared/lib/api";

interface AuditEntry {
  id: string;
  action: string;
  actorEmail: string;
  resourceType: string;
  resourceId?: string;
  details: string;
  ipAddress?: string;
  createdAt: string;
}

interface AuthorityDashboardDto {
  summary: { totalRequests: number; pendingReview: number; approved: number; centresNotified: number };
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
  auditLogs: AuditEntry[];
}

interface AdminUserDto {
  id: string;
  fullName: string;
  email: string;
  role: "EXAMINEE" | "SCRIBE" | "AUTHORITY" | "ADMIN";
  verified: boolean;
  phoneMasked: string;
  demoAccount: boolean;
  createdAt: string;
}

function logDeepLink(l: AuditEntry): { href: string; label: string } {
  if (l.resourceType === "User") return { href: "/authority?view=users", label: "Users" };
  if (l.resourceType === "ExaminationRequest") return { href: "/authority?view=requests", label: "Requests" };
  return { href: "/authority?view=review", label: "Review" };
}

function AuthorityContent() {
  const searchParams = useSearchParams();
  const { lang, user, authLoading } = useApp();
  const { pushToast } = useToast();
  const isBn = lang === "bn";
  const isAdmin = user?.role === "ADMIN";
  const rawView = searchParams?.get("view") ?? "review";
  const view = isAdmin || rawView === "review" || rawView === "activity" ? rawView : "review";

  const [data, setData] = useState<AuthorityDashboardDto | null>(null);
  const [users, setUsers] = useState<AdminUserDto[]>([]);
  const [logs, setLogs] = useState<AuditEntry[]>([]);
  const [logQuery, setLogQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [blindMode, setBlindMode] = useState(false);

  const [decisionModal, setDecisionModal] = useState<{ matchId: string; decision: "APPROVED" | "REJECTED" } | null>(null);
  const [reason, setReason] = useState("Policy 2025 Class 8 qualification verified; safeguarding noted.");

  const [editingUser, setEditingUser] = useState<AdminUserDto | null>(null);
  const [editingReq, setEditingReq] = useState<{ id: string; status: string; centreName: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const dash = await apiRequest<AuthorityDashboardDto>("/api/v1/authority/dashboard");
      setData(dash);
      setLogs(dash.auditLogs);
      if (user?.role === "ADMIN") {
        const [uList, aLogs] = await Promise.all([
          apiRequest<AdminUserDto[]>("/api/v1/admin/users"),
          apiRequest<AuditEntry[]>("/api/v1/admin/activity-logs"),
        ]);
        setUsers(uList);
        setLogs(aLogs);
      }
    } catch (e) {
      pushToast(e instanceof ApiClientError ? e.message : "Authority access required.", "error");
    } finally {
      setLoading(false);
    }
  }, [user?.role, pushToast]);

  useEffect(() => {
    if (user && (user.role === "AUTHORITY" || user.role === "ADMIN")) void load();
    else if (!authLoading) setLoading(false);
  }, [user, authLoading, load]);

  const confirmDecision = async () => {
    if (!decisionModal || !reason.trim()) return;
    try {
      await apiRequest(`/api/v1/authority/matches/${decisionModal.matchId}/decision`, {
        method: "POST",
        body: JSON.stringify({ decision: decisionModal.decision, reason: reason.trim() }),
      });
      pushToast(`Decision recorded: ${decisionModal.decision}`, "success");
      setDecisionModal(null);
      await load();
    } catch (e) {
      pushToast(e instanceof ApiClientError ? e.message : "Decision failed", "error");
    }
  };

  const notifyCentre = async (requestId: string) => {
    try {
      const res = await apiRequest<{ simulatedNotice: string }>(`/api/v1/authority/requests/${requestId}/notify-centre`, { method: "POST" });
      pushToast(res.simulatedNotice, "success");
      await load();
    } catch (e) {
      pushToast(e instanceof ApiClientError ? e.message : "Failed to notify centre", "error");
    }
  };

  const saveUser = async () => {
    if (!editingUser) return;
    try {
      await apiRequest(`/api/v1/admin/users/${editingUser.id}`, {
        method: "PATCH",
        body: JSON.stringify({ role: editingUser.role, verified: editingUser.verified }),
      });
      pushToast("Role & verification updated (personal profile & email remain locked).", "success");
      setEditingUser(null);
      await load();
    } catch (e) {
      pushToast(e instanceof ApiClientError ? e.message : "Update failed", "error");
    }
  };

  const deleteUser = async (id: string, email: string) => {
    if (!confirm(`Delete account ${email}?`)) return;
    try {
      await apiRequest(`/api/v1/admin/users/${id}`, { method: "DELETE" });
      pushToast(`Deleted ${email}`, "warning");
      await load();
    } catch (e) {
      pushToast(e instanceof ApiClientError ? e.message : "Delete failed", "error");
    }
  };

  const saveReq = async () => {
    if (!editingReq) return;
    try {
      await apiRequest(`/api/v1/admin/requests/${editingReq.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: editingReq.status, centreName: editingReq.centreName }),
      });
      pushToast("Request updated.", "success");
      setEditingReq(null);
      await load();
    } catch (e) {
      pushToast(e instanceof ApiClientError ? e.message : "Update failed", "error");
    }
  };

  const deleteReq = async (id: string) => {
    if (!confirm("Delete this examination request?")) return;
    try {
      await apiRequest(`/api/v1/admin/requests/${id}`, { method: "DELETE" });
      pushToast("Request deleted.", "warning");
      await load();
    } catch (e) {
      pushToast(e instanceof ApiClientError ? e.message : "Delete failed", "error");
    }
  };

  const titles: Record<string, { bn: string; en: string; sub: string }> = {
    review: { bn: "রিভিউ কিউ", en: "Review Queue", sub: "Human verification & Blind Review mode" },
    users: { bn: "ইউজার ম্যানেজমেন্ট", en: "User Management", sub: "Governance only — email & personal profile are user-owned" },
    requests: { bn: "আবেদন ম্যানেজমেন্ট", en: "Manage Requests", sub: "Update status/centre or remove demo records" },
    activity: { bn: "অ্যাক্টিভিটি লগ", en: "Activity Log", sub: "Immutable audit trail with IP detection & deep links" },
  };
  const currentTitle = titles[view] ?? titles.review;

  if (authLoading || loading) {
    return (
      <DashboardShell title={isBn ? currentTitle.bn : currentTitle.en}>
        <DashboardSkeleton />
      </DashboardShell>
    );
  }

  if (!user || (user.role !== "AUTHORITY" && user.role !== "ADMIN")) {
    return (
      <DashboardShell title="Authority Console">
        <div className="saas-card mx-auto max-w-md p-10 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-[var(--color-warning)]" />
          <h2 className="mt-4 text-xl font-bold">{isBn ? "অ্যাডমিন / কর্তৃপক্ষ অ্যাক্সেস প্রয়োজন" : "Authority / Admin Required"}</h2>
          <Link href="/login" className="btn-primary mt-6">Sign in</Link>
        </div>
      </DashboardShell>
    );
  }

  const filteredLogs = logs.filter((l) => {
    const q = logQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      l.action.toLowerCase().includes(q) ||
      l.actorEmail.toLowerCase().includes(q) ||
      l.details.toLowerCase().includes(q) ||
      (l.ipAddress ?? "").toLowerCase().includes(q)
    );
  });

  const total = Math.max(1, data?.summary.totalRequests ?? 1);
  const approvedPct = Math.round(((data?.summary.approved ?? 0) / total) * 100);
  const pendingPct = Math.round(((data?.summary.pendingReview ?? 0) / total) * 100);

  return (
    <DashboardShell
      title={isBn ? currentTitle.bn : currentTitle.en}
      subtitle={currentTitle.sub}
    >
      {data && (
        <div className="space-y-6">
          {/* Calm KPI Summary Row */}
          <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="saas-card p-5">
              <div className="text-xs font-medium text-[var(--color-text-muted)]">Total Requests</div>
              <div className="mt-2 text-3xl font-bold">{data.summary.totalRequests}</div>
            </div>
            <div className="saas-card p-5">
              <div className="text-xs font-medium text-[var(--color-text-muted)]">Pending Review</div>
              <div className="mt-2 text-3xl font-bold text-[var(--color-warning)]">{data.summary.pendingReview}</div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--color-bg-elevated)]">
                <div className="h-full bg-[var(--color-warning)]" style={{ width: `${pendingPct}%` }} />
              </div>
            </div>
            <div className="saas-card p-5">
              <div className="text-xs font-medium text-[var(--color-text-muted)]">Approved</div>
              <div className="mt-2 text-3xl font-bold text-[var(--color-success)]">{data.summary.approved}</div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--color-bg-elevated)]">
                <div className="h-full bg-[var(--color-success)]" style={{ width: `${approvedPct}%` }} />
              </div>
            </div>
            <div className="saas-card p-5">
              <div className="text-xs font-medium text-[var(--color-text-muted)]">{isAdmin ? "Accounts" : "Centres Notified"}</div>
              <div className="mt-2 text-3xl font-bold text-[var(--color-brand-primary)]">
                {isAdmin ? users.length : data.summary.centresNotified}
              </div>
            </div>
          </section>

          {/* VIEW 1: Review Queue */}
          {view === "review" && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button type="button" onClick={() => setBlindMode(!blindMode)} className="btn-secondary px-3.5 py-1.5 text-xs">
                  {blindMode ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  <span>{blindMode ? "Blind Review ON" : "Enable Blind Review"}</span>
                </button>
              </div>
              {data.requests.map((r, i) => (
                <section key={r.id} className="saas-card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-base font-bold">{r.examName}</h2>
                      <p className="text-xs text-[var(--color-text-muted)]">
                        {blindMode ? `Candidate #${i + 1} (Redacted)` : r.examineeName} • {r.subject} • {r.centreName} • +{r.extraTimeMinutes}m extra
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="status-badge status-warning">{r.status}</span>
                      <button type="button" onClick={() => void notifyCentre(r.id)} className="btn-secondary px-3 py-1 text-xs">
                        <Bell className="h-3.5 w-3.5" /> {r.centreNotified ? "Notified" : "Notify"}
                      </button>
                    </div>
                  </div>
                  <div className="mt-4 grid gap-3 md:grid-cols-2">
                    {r.matches.map((m) => (
                      <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-3.5">
                        <div>
                          <div className="text-xs font-bold text-[var(--color-brand-primary)]">{m.slotType} • {m.status}</div>
                          <div className="text-sm font-semibold">{blindMode ? `Verified Scribe (${m.slotType})` : m.scribeName}</div>
                          <div className="text-[11px] text-[var(--color-text-muted)]">Decision: {m.authorityDecision}</div>
                        </div>
                        <div className="flex gap-1.5">
                          <button type="button" onClick={() => setDecisionModal({ matchId: m.id, decision: "APPROVED" })} className="btn-primary px-3 py-1 text-xs">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                          </button>
                          <button type="button" onClick={() => setDecisionModal({ matchId: m.id, decision: "REJECTED" })} className="rounded-lg border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] px-3 py-1 text-xs font-semibold text-[var(--color-danger)]">
                            <XCircle className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}

          {/* VIEW 2: User Management (Super Admin: Governance Only) */}
          {view === "users" && isAdmin && (
            <div className="saas-card overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="border-b border-[var(--color-border)] bg-[var(--color-bg-elevated)] text-xs uppercase text-[var(--color-text-muted)]">
                  <tr>
                    <th className="px-4 py-3">Member (Self-Owned)</th>
                    <th className="px-4 py-3">Fixed Email</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Verified</th>
                    <th className="px-4 py-3 text-right">Governance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-[var(--color-surface-hover)]">
                      <td className="px-4 py-3 font-semibold">{u.fullName}</td>
                      <td className="px-4 py-3 text-xs text-[var(--color-text-secondary)]">
                        <Lock className="mr-1 inline h-3 w-3 opacity-70" />
                        {u.email}
                      </td>
                      <td className="px-4 py-3"><span className="status-badge status-success">{u.role}</span></td>
                      <td className="px-4 py-3 text-xs">{u.verified ? "Yes" : "Pending"}</td>
                      <td className="px-4 py-3 text-right">
                        <button type="button" onClick={() => setEditingUser({ ...u })} className="btn-secondary mr-1.5 px-2.5 py-1 text-xs">
                          <Edit3 className="h-3.5 w-3.5" /> Role
                        </button>
                        <button type="button" disabled={u.id === user.id} onClick={() => void deleteUser(u.id, u.email)} className="rounded-lg border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--color-danger)] disabled:opacity-40">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* VIEW 3: Request Management */}
          {view === "requests" && isAdmin && (
            <div className="saas-card overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="border-b border-[var(--color-border)] bg-[var(--color-bg-elevated)] text-xs uppercase text-[var(--color-text-muted)]">
                  <tr>
                    <th className="px-4 py-3">Exam</th>
                    <th className="px-4 py-3">Centre</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {data.requests.map((r) => (
                    <tr key={r.id} className="hover:bg-[var(--color-surface-hover)]">
                      <td className="px-4 py-3 font-semibold">{r.examName} ({r.subject})</td>
                      <td className="px-4 py-3 text-xs text-[var(--color-text-secondary)]">{r.centreName}</td>
                      <td className="px-4 py-3"><span className="status-badge status-warning">{r.status}</span></td>
                      <td className="px-4 py-3 text-right">
                        <button type="button" onClick={() => setEditingReq({ id: r.id, status: r.status, centreName: r.centreName })} className="btn-secondary mr-1.5 px-2.5 py-1 text-xs">
                          <Edit3 className="h-3.5 w-3.5" /> Edit
                        </button>
                        <button type="button" onClick={() => void deleteReq(r.id)} className="rounded-lg border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--color-danger)]">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* VIEW 4: Searchable Activity Log with IP Detection & Deep Links */}
          {view === "activity" && (
            <div className="space-y-4">
              <div className="relative max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[var(--color-text-muted)]" />
                <input
                  value={logQuery}
                  onChange={(e) => setLogQuery(e.target.value)}
                  placeholder="Search action, user, or IP..."
                  className="input-field pl-10 text-sm"
                />
              </div>
              <div className="saas-card overflow-x-auto">
                <table className="w-full min-w-[780px] text-left text-xs">
                  <thead className="border-b border-[var(--color-border)] bg-[var(--color-bg-elevated)] uppercase text-[var(--color-text-muted)]">
                    <tr>
                      <th className="px-4 py-3">Action</th>
                      <th className="px-4 py-3">Actor</th>
                      <th className="px-4 py-3">IP Address</th>
                      <th className="px-4 py-3">Details</th>
                      <th className="px-4 py-3">Open</th>
                      <th className="px-4 py-3">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border)]">
                    {filteredLogs.map((l) => {
                      const target = logDeepLink(l);
                      return (
                        <tr key={l.id} className="hover:bg-[var(--color-surface-hover)]">
                          <td className="px-4 py-3 font-bold text-[var(--color-brand-primary)]">{l.action}</td>
                          <td className="px-4 py-3">{l.actorEmail}</td>
                          <td className="px-4 py-3 font-mono text-[11px] text-[var(--color-text-secondary)]">
                            {l.ipAddress ?? "internal"}
                          </td>
                          <td className="px-4 py-3 text-[var(--color-text-secondary)]">{l.details}</td>
                          <td className="px-4 py-3">
                            <Link href={target.href} className="inline-flex items-center gap-1 font-semibold text-[var(--color-brand-primary)] underline">
                              <span>{target.label}</span>
                              <ExternalLink className="h-3 w-3" />
                            </Link>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-[var(--color-text-muted)]">
                            {new Date(l.createdAt).toLocaleString()}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Decision Modal */}
      {decisionModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="saas-card w-full max-w-md p-6">
            <h3 className="text-lg font-bold">Confirm {decisionModal.decision}</h3>
            <textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} className="input-field mt-3" />
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setDecisionModal(null)} className="btn-secondary text-xs">Cancel</button>
              <button type="button" onClick={() => void confirmDecision()} className="btn-primary text-xs">Submit</button>
            </div>
          </div>
        </div>
      )}

      {/* Governance-Only User Modal (Email & Name strictly read-only) */}
      {editingUser && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="saas-card w-full max-w-md space-y-3 p-6">
            <h3 className="text-lg font-bold">Manage Role &amp; Verification</h3>
            <p className="text-xs text-[var(--color-text-muted)]">
              Personal profile name, photo &amp; email are owned by the member and cannot be modified by Super Admin.
            </p>
            <label className="block text-xs font-semibold">
              Member (Read-only)
              <input disabled readOnly value={`${editingUser.fullName} (${editingUser.email})`} className="input-field mt-1 opacity-60" />
            </label>
            <label className="block text-xs font-semibold">
              Role
              <select value={editingUser.role} onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value as AdminUserDto["role"] })} className="input-field mt-1">
                <option value="EXAMINEE">EXAMINEE</option>
                <option value="SCRIBE">SCRIBE</option>
                <option value="AUTHORITY">AUTHORITY</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold">
              <input type="checkbox" checked={editingUser.verified} onChange={(e) => setEditingUser({ ...editingUser, verified: e.target.checked })} />
              Verified Account
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingUser(null)} className="btn-secondary text-xs">Cancel</button>
              <button type="button" onClick={() => void saveUser()} className="btn-primary text-xs">Save Governance</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Request Modal */}
      {editingReq && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="saas-card w-full max-w-md space-y-3 p-6">
            <h3 className="text-lg font-bold">Edit Request</h3>
            <label className="block text-xs font-semibold">
              Status
              <select value={editingReq.status} onChange={(e) => setEditingReq({ ...editingReq, status: e.target.value })} className="input-field mt-1">
                <option value="SUBMITTED">SUBMITTED</option>
                <option value="MATCHING">MATCHING</option>
                <option value="AUTHORITY_REVIEW">AUTHORITY_REVIEW</option>
                <option value="APPROVED">APPROVED</option>
                <option value="REJECTED">REJECTED</option>
              </select>
            </label>
            <label className="block text-xs font-semibold">
              Centre Name
              <input value={editingReq.centreName} onChange={(e) => setEditingReq({ ...editingReq, centreName: e.target.value })} className="input-field mt-1" />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingReq(null)} className="btn-secondary text-xs">Cancel</button>
              <button type="button" onClick={() => void saveReq()} className="btn-primary text-xs">Save Request</button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}

export default function AuthorityDashboardPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm">Loading console…</div>}>
      <AuthorityContent />
    </Suspense>
  );
}
