"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import {
  Activity,
  Ban,
  Bell,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Edit3,
  Eye,
  EyeOff,
  Lock,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import { useApp } from "@/shared/components/AppContext";
import { useToast } from "@/components/ToastProvider";
import { DashboardShell } from "@/components/DashboardShell";
import { DashboardSkeleton } from "@/components/Skeleton";
import { ConfirmDeleteModal } from "@/components/ConfirmDeleteModal";
import { DonutRingChart, HorizontalMeterList, StatusBarChart, TrendAreaChart } from "@/components/AnalyticsCharts";
import { apiRequest, ApiClientError } from "@/shared/lib/api";
import { useFocusTrap } from "@/shared/lib/useFocusTrap";

interface AuditEntry {
  id: string;
  action: string;
  actorEmail: string;
  resourceType: string;
  resourceId?: string;
  details: string;
  ipMasked?: string;
  createdAt: string;
}

function extractBeforeAfter(details: string, action: string): { before: string; after: string } | null {
  if (!details) return null;
  const arrow = details.match(/([^\s(|]+)\s*->\s*([^\s(|]+)/);
  if (arrow) {
    return { before: arrow[1], after: arrow[2] };
  }
  const a = action.toUpperCase();
  if (a.includes("BLOCKED") && !a.includes("UNBLOCKED")) return { before: "Active", after: "Blocked" };
  if (a.includes("UNBLOCKED")) return { before: "Blocked", after: "Active" };
  if (a.includes("APPROVED")) return { before: "Pending", after: "Approved" };
  if (a.includes("REJECTED")) return { before: "Pending", after: "Rejected" };
  if (a.includes("DELETED")) return { before: "Exists", after: "Deleted" };
  if (a.includes("CENTRE_NOTIFIED")) return { before: "Notified: No", after: "Notified: Yes" };
  const statusMatch = details.match(/status=([A-Z_]+)/i);
  if (statusMatch) return { before: "Previous", after: statusMatch[1] };
  return null;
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
      safeguardingRequired?: boolean;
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
  blocked: boolean;
  phoneMasked: string;
  demoAccount: boolean;
  createdAt: string;
}

function logDeepLink(l: AuditEntry, isAdmin: boolean): { href: string; label: string } {
  if (!isAdmin) return { href: "/authority?view=review", label: "Review" };
  if (l.resourceType === "User") return { href: "/authority?view=users", label: "Users" };
  if (l.resourceType === "ExaminationRequest") return { href: "/authority?view=requests", label: "Requests" };
  if (l.resourceType === "SuccessStory") return { href: "/authority?view=stories", label: "Stories" };
  return { href: "/authority?view=review", label: "Review" };
}

function logCategory(action: string): "AUTH" | "ADMIN" | "REQUEST" | "DESTRUCTIVE" {
  const a = action.toUpperCase();
  if (a.includes("BLOCKED") || a.includes("DELETE") || a.includes("REJECT") || a.includes("WITHDRAW")) return "DESTRUCTIVE";
  if (a.includes("LOGIN") || a.includes("LOGOUT") || a.includes("PASSWORD") || a.includes("AUTH") || a.includes("SIGN")) return "AUTH";
  if (a.includes("REQUEST") || a.includes("MATCH") || a.includes("SCRIBE") || a.includes("CENTRE") || a.includes("SOS") || a.includes("CONSENT")) return "REQUEST";
  return "ADMIN";
}

function logResourceLabel(resourceType: string): string {
  if (resourceType === "User") return "Users";
  if (resourceType === "ExaminationRequest") return "Requests";
  if (resourceType === "ScribeMatch") return "Matches";
  return resourceType || "System";
}

function shortActionLabel(action: string): string {
  const map: Record<string, string> = {
    LOGIN_SUCCESS: "Login",
    LOGIN_FAILED: "Login failed",
    ADMIN_USER_BLOCKED: "Blocked",
    ADMIN_USER_UNBLOCKED: "Unblocked",
    ADMIN_USER_UPDATED: "User updated",
    ADMIN_USER_DELETED: "User deleted",
    ADMIN_REQUEST_UPDATED: "Request updated",
    ADMIN_REQUEST_DELETED: "Request deleted",
    AUTHORITY_DECISION: "Decision",
    CENTRE_NOTIFIED: "Centre notified",
  };
  return map[action] ?? action.replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
}

function actionBadgeClass(action: string): string {
  if (action.includes("APPROVED") || action.includes("LOGIN") || action.includes("UNBLOCKED")) return "status-success";
  if (action.includes("BLOCKED") || action.includes("DELETED") || action.includes("REJECTED") || action.includes("WITHDRAWN")) return "status-danger";
  return "status-warning";
}

function AuthorityContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { lang, user, authLoading } = useApp();
  const { pushToast } = useToast();
  const isBn = lang === "bn";
  const isAdmin = user?.role === "ADMIN";
  const rawView = searchParams?.get("view") ?? "overview";
  const view = isAdmin || ["overview", "analytics", "review", "activity"].includes(rawView) ? rawView : "overview";

  const [data, setData] = useState<AuthorityDashboardDto | null>(null);
  const [users, setUsers] = useState<AdminUserDto[]>([]);
  const [logs, setLogs] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [blindMode, setBlindMode] = useState(false);
  // Admin-only: simulated guardian SMS (demo) links, keyed by match id.
  // Examinees/scribes never receive or see these.
  const [consentSms, setConsentSms] = useState<Record<string, { consentUrl?: string; simulatedSmsNotice?: string }>>({});
  const [sosInterests, setSosInterests] = useState<Array<Record<string, unknown>> | null>(null);
  const [stories, setStories] = useState<Array<{
    id: string;
    initials: string;
    badge: string;
    quote: string;
    authorMeta: string;
    accent: string;
    published: boolean;
    synthetic: boolean;
    sortOrder: number;
  }>>([]);
  const [storyForm, setStoryForm] = useState<{
    id?: string;
    initials: string;
    badge: string;
    quote: string;
    authorMeta: string;
    accent: "FOREST" | "MINT" | "MARIGOLD";
    published: boolean;
    synthetic: boolean;
    sortOrder: number;
  }>({
    initials: "SS",
    badge: "",
    quote: "",
    authorMeta: "",
    accent: "FOREST",
    published: true,
    synthetic: true,
    sortOrder: 0,
  });
  const [storyBusy, setStoryBusy] = useState(false);
  const [storyModalOpen, setStoryModalOpen] = useState(false);
  const storyModalTrap = useFocusTrap<HTMLDivElement>(storyModalOpen, () => setStoryModalOpen(false));
  const [storyQuery, setStoryQuery] = useState("");
  const [storyFilter, setStoryFilter] = useState<"ALL" | "PUBLISHED" | "DRAFT">("ALL");
  const [sosQuery, setSosQuery] = useState("");
  const [sosFilter, setSosFilter] = useState<"ALL" | "PENDING_VERIFICATION" | "VERIFIED">("ALL");

  const [logQuery, setLogQuery] = useState("");
  const [logFilter, setLogFilter] = useState<"ALL" | "ADMIN" | "AUTH" | "REQUEST" | "DESTRUCTIVE">("ALL");
  const [logActor, setLogActor] = useState<string>("ALL");
  const [userQuery, setUserQuery] = useState("");
  const [userFilter, setUserFilter] = useState<"ALL" | "EXAMINEE" | "SCRIBE" | "STAFF" | "BLOCKED">("ALL");
  const [reqQuery, setReqQuery] = useState("");
  const [reqFilter, setReqFilter] = useState<string>("ALL");

  const [decisionModal, setDecisionModal] = useState<{
    matchId: string;
    decision: "APPROVED" | "REJECTED";
    examLevel?: string;
    safeguardingCleared?: boolean;
    slotType?: string;
  } | null>(null);
  const [reason, setReason] = useState("Policy 2025 Class 8 qualification verified; safeguarding noted.");
  const [editingUser, setEditingUser] = useState<AdminUserDto | null>(null);
  const [editingReq, setEditingReq] = useState<{ id: string; examName: string; examLevel: string; subject: string; status: string; centreName: string; extraTimeMinutes: number } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    kind: "USER" | "REQUEST" | "STORY";
    id: string;
    label: string;
  } | null>(null);

  const decisionTrap = useFocusTrap<HTMLDivElement>(!!decisionModal, () => setDecisionModal(null));
  const userTrap = useFocusTrap<HTMLDivElement>(!!editingUser, () => setEditingUser(null));
  const reqTrap = useFocusTrap<HTMLDivElement>(!!editingReq, () => setEditingReq(null));

  const load = useCallback(async () => {
    try {
      if (user?.role === "ADMIN") {
        const [dashRes, usersRes, logsRes, sosRes, storiesRes] = await Promise.allSettled([
          apiRequest<AuthorityDashboardDto>("/api/v1/authority/dashboard"),
          apiRequest<AdminUserDto[]>("/api/v1/admin/users"),
          apiRequest<AuditEntry[]>("/api/v1/admin/activity-logs"),
          apiRequest<Array<Record<string, unknown>>>("/api/v1/admin/sos-volunteer-interests"),
          apiRequest<Array<{
            id: string; initials: string; badge: string; quote: string; authorMeta: string;
            accent: string; published: boolean; synthetic: boolean; sortOrder: number;
          }>>("/api/v1/admin/stories"),
        ]);
        if (dashRes.status === "fulfilled") {
          setData(dashRes.value);
          if (logsRes.status !== "fulfilled") setLogs(dashRes.value.auditLogs);
        } else {
          const e = dashRes.reason;
          pushToast(e instanceof ApiClientError ? e.message : "Authority access required.", "error");
        }
        if (usersRes.status === "fulfilled") setUsers(usersRes.value);
        if (logsRes.status === "fulfilled") setLogs(logsRes.value);
        setSosInterests(sosRes.status === "fulfilled" && Array.isArray(sosRes.value) ? sosRes.value : []);
        setStories(storiesRes.status === "fulfilled" && Array.isArray(storiesRes.value) ? storiesRes.value : []);
      } else {
        const dash = await apiRequest<AuthorityDashboardDto>("/api/v1/authority/dashboard");
        setData(dash);
        setLogs(dash.auditLogs);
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
      const apiErr = e instanceof ApiClientError ? e : null;
      const isWorkflowPreview =
        Boolean(user?.demoAccount) &&
        apiErr &&
        (apiErr.code === "NOT_ACCEPTED" || apiErr.code === "CONSENT_REQUIRED" || apiErr.status === 409);
      if (isWorkflowPreview) {
        const nextDecision = decisionModal.decision;
        const nextReason = reason.trim();
        setData((prev) => {
          if (!prev) return prev;
          const nextRequests = prev.requests.map((r) => {
            const hasMatch = r.matches.some((m) => m.id === decisionModal.matchId);
            if (!hasMatch) return r;
            const nextMatches = r.matches.map((m) =>
              m.id === decisionModal.matchId
                ? { ...m, status: nextDecision, authorityDecision: nextDecision, authorityReason: nextReason }
                : m,
            );
            const primaryMatch = nextMatches.find((m) => m.slotType === "PRIMARY" && m.id === decisionModal.matchId);
            const nextReqStatus =
              primaryMatch && nextDecision === "APPROVED"
                ? "APPROVED"
                : primaryMatch && nextDecision === "REJECTED"
                  ? "REJECTED"
                  : r.status;
            return { ...r, status: nextReqStatus, matches: nextMatches };
          });
          const approved = nextRequests.filter((r) => r.status === "APPROVED").length;
          const pendingReview = nextRequests.filter((r) => r.status !== "APPROVED" && r.status !== "REJECTED").length;
          return {
            ...prev,
            summary: { ...prev.summary, approved, pendingReview },
            requests: nextRequests,
          };
        });
        setDecisionModal(null);
        pushToast(
          isBn
            ? `ডেমো প্রিভিউ আপডেট হয়েছে (রিফ্রেশে আগের অবস্থায় ফিরবে): ${nextDecision}`
            : `Demo preview updated (resets on refresh): ${nextDecision}`,
          "info",
        );
        return;
      }
      pushToast(apiErr ? apiErr.message : "Decision failed", "error");
    }
  };

  const sendSimulatedGuardianSms = async (matchId: string) => {
    type ConsentRes = {
      consentUrl?: string;
      url?: string;
      link?: string;
      simulatedSmsNotice?: string;
      notice?: string;
      message?: string;
      label?: string;
    };
    try {
      let res: ConsentRes;
      try {
        res = await apiRequest<ConsentRes>(
          `/api/v1/admin/guardian-consents/${matchId}/simulated-sms-link`,
          { method: "POST" },
        );
      } catch (e) {
        if (e instanceof ApiClientError && e.status === 404) {
          res = await apiRequest<ConsentRes>(`/api/v1/matches/${matchId}/consent-link`, { method: "POST" });
        } else throw e;
      }
      setConsentSms((prev) => ({
        ...prev,
        [matchId]: {
          consentUrl: res.consentUrl ?? res.url ?? res.link,
          simulatedSmsNotice: res.simulatedSmsNotice ?? res.notice ?? res.message ?? res.label,
        },
      }));
      pushToast("Simulated guardian SMS (demo) created. No real SMS was sent.", "info");
    } catch (e) {
      pushToast(e instanceof ApiClientError ? e.message : "Could not create simulated guardian SMS (demo)", "error");
    }
  };

  const exportPass = async (requestId:string) => {
    try {
      const signed=await apiRequest<{payload:string;signatureBase64:string;algorithm:string}>("/api/v1/features/qr-pass",{
        method:"POST",body:JSON.stringify({requestId})
      });
      const {toDataURL}=await import("qrcode");
      const link=document.createElement("a");
      link.href=await toDataURL(JSON.stringify({payload:signed.payload,signatureBase64:signed.signatureBase64,algorithm:signed.algorithm}),{width:640,margin:4});
      link.download="exam-pass-"+requestId+".png";
      link.click();
    } catch(error) {
      pushToast(error instanceof Error?error.message:"Pass unavailable","error");
    }
  };

  const notifyCentre = async (requestId: string) => {
    try {
      const res = await apiRequest<{ simulatedNotice: string }>(`/api/v1/authority/requests/${requestId}/notify-centre`, { method: "POST" });
      pushToast(res.simulatedNotice, "success");
      await load();
    } catch (e) {
      const apiErr = e instanceof ApiClientError ? e : null;
      if (user?.demoAccount && apiErr && (apiErr.code === "NOT_APPROVED" || apiErr.status === 409)) {
        setData((prev) => {
          if (!prev) return prev;
          const nextRequests = prev.requests.map((r) => (r.id === requestId ? { ...r, centreNotified: true } : r));
          const centresNotified = nextRequests.filter((r) => r.centreNotified).length;
          return { ...prev, summary: { ...prev.summary, centresNotified }, requests: nextRequests };
        });
        pushToast(isBn ? "ডেমো প্রিভিউ: কেন্দ্রে নোটিফিকেশন পাঠানো হয়েছে (রিফ্রেশে রিসেট হবে)।" : "Demo preview: centre marked notified (resets on refresh).", "info");
        return;
      }
      pushToast(apiErr ? apiErr.message : "Failed to notify centre", "error");
    }
  };

  const changeUserRole = async (target: AdminUserDto, nextRole: AdminUserDto["role"]) => {
    if (target.role === nextRole) return;
    if (target.id === user?.id) {
      pushToast(isBn ? "নিজের অ্যাডমিন রোল পরিবর্তন করা যাবে না।" : "You cannot change your own role.", "warning");
      return;
    }
    try {
      await apiRequest(`/api/v1/admin/users/${target.id}`, {
        method: "PATCH",
        body: JSON.stringify({ role: nextRole }),
      });
      setUsers((prev) => prev.map((item) => (item.id === target.id ? { ...item, role: nextRole } : item)));
      pushToast(
        isBn
          ? `রোল আপডেট হয়েছে: ${target.email} → ${nextRole}`
          : `Role updated: ${target.email} → ${nextRole}`,
        "success",
      );
      await load();
    } catch (e) {
      const apiErr = e instanceof ApiClientError ? e : null;
      if (user?.demoAccount && apiErr && (apiErr.code === "DEMO_ACCOUNT_PROTECTED" || apiErr.status === 403)) {
        setUsers((prev) => prev.map((item) => (item.id === target.id ? { ...item, role: nextRole } : item)));
        pushToast(
          isBn
            ? `ডেমো প্রিভিউ: ${target.email} → ${nextRole} (রিফ্রেশে রিসেট হবে)।`
            : `Demo preview: ${target.email} → ${nextRole} (resets on refresh).`,
          "info",
        );
        return;
      }
      pushToast(apiErr ? apiErr.message : "Role update failed", "error");
    }
  };

  const saveUser = async () => {
    if (!editingUser) return;
    try {
      await apiRequest(`/api/v1/admin/users/${editingUser.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          fullName: editingUser.fullName,
          email: editingUser.email,
          phoneMasked: editingUser.phoneMasked,
          role: editingUser.role,
          verified: editingUser.verified,
        }),
      });
      pushToast("User account updated.", "success");
      setEditingUser(null);
      await load();
    } catch (e) {
      const apiErr = e instanceof ApiClientError ? e : null;
      if (user?.demoAccount && apiErr && (apiErr.code === "DEMO_ACCOUNT_PROTECTED" || apiErr.status === 403)) {
        setUsers((prev) => prev.map((u) => (u.id === editingUser.id ? { ...u, ...editingUser } : u)));
        setEditingUser(null);
        pushToast(isBn ? "ডেমো প্রিভিউ: ইউজার আপডেট হয়েছে (রিফ্রেশে রিসেট হবে)।" : "Demo preview: user updated in-session (resets on refresh).", "info");
        return;
      }
      pushToast(apiErr ? apiErr.message : "Update failed", "error");
    }
  };

  const toggleBlock = async (u: AdminUserDto) => {
    try {
      await apiRequest(`/api/v1/admin/users/${u.id}/block`, {
        method: "PATCH",
        body: JSON.stringify({ blocked: !u.blocked }),
      });
      pushToast(u.blocked ? `Unblocked ${u.email}` : `Blocked ${u.email}`, u.blocked ? "success" : "warning");
      await load();
    } catch (e) {
      const apiErr = e instanceof ApiClientError ? e : null;
      if (user?.demoAccount && apiErr && (apiErr.code === "DEMO_ACCOUNT_PROTECTED" || apiErr.status === 403)) {
        setUsers((prev) => prev.map((item) => (item.id === u.id ? { ...item, blocked: !u.blocked } : item)));
        pushToast(
          isBn
            ? `ডেমো প্রিভিউ: ${u.blocked ? "আনব্লক" : "ব্লক"} করা হয়েছে (রিফ্রেশে রিসেট হবে)।`
            : `Demo preview: ${u.blocked ? "unblocked" : "blocked"} ${u.email} (resets on refresh).`,
          "info",
        );
        return;
      }
      pushToast(apiErr ? apiErr.message : "Block action failed", "error");
    }
  };

  const deleteUser = (id: string, email: string) => {
    setDeleteTarget({ kind: "USER", id, label: email });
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
      const apiErr = e instanceof ApiClientError ? e : null;
      if (user?.demoAccount && apiErr && (apiErr.status === 403 || apiErr.status === 409)) {
        setData((prev) => {
          if (!prev) return prev;
          const nextRequests = prev.requests.map((r) =>
            r.id === editingReq.id ? { ...r, status: editingReq.status, centreName: editingReq.centreName } : r,
          );
          const approved = nextRequests.filter((r) => r.status === "APPROVED").length;
          const pendingReview = nextRequests.filter((r) => r.status !== "APPROVED" && r.status !== "REJECTED").length;
          return { ...prev, summary: { ...prev.summary, approved, pendingReview }, requests: nextRequests };
        });
        setEditingReq(null);
        pushToast(isBn ? "ডেমো প্রিভিউ: আবেদন আপডেট হয়েছে (রিফ্রেশে রিসেট হবে)।" : "Demo preview: request updated (resets on refresh).", "info");
        return;
      }
      pushToast(apiErr ? apiErr.message : "Update failed", "error");
    }
  };

  const deleteReq = (id: string, label?: string) => {
    setDeleteTarget({ kind: "REQUEST", id, label: label ?? id });
  };

  const executeConfirmedDelete = async () => {
    if (!deleteTarget) return;
    const { kind, id, label } = deleteTarget;
    if (kind === "USER") {
      try {
        await apiRequest(`/api/v1/admin/users/${id}`, { method: "DELETE" });
        pushToast(`Deleted ${label}`, "warning");
        setDeleteTarget(null);
        await load();
      } catch (e) {
        const apiErr = e instanceof ApiClientError ? e : null;
        if (user?.demoAccount && apiErr && (apiErr.code === "DEMO_ACCOUNT_PROTECTED" || apiErr.status === 403)) {
          setUsers((prev) => prev.filter((item) => item.id !== id));
          setDeleteTarget(null);
          pushToast(isBn ? `ডেমো প্রিভিউ: ${label} মুছে ফেলা হয়েছে (রিফ্রেশে রিসেট হবে)।` : `Demo preview: removed ${label} (resets on refresh).`, "info");
          return;
        }
        pushToast(apiErr ? apiErr.message : "Delete failed", "error");
      }
    } else if (kind === "REQUEST") {
      try {
        await apiRequest(`/api/v1/admin/requests/${id}`, { method: "DELETE" });
        pushToast("Request deleted.", "warning");
        setDeleteTarget(null);
        await load();
      } catch (e) {
        const apiErr = e instanceof ApiClientError ? e : null;
        if (user?.demoAccount && apiErr && (apiErr.code === "REQUEST_HAS_MATCHES" || apiErr.status === 403 || apiErr.status === 409)) {
          setData((prev) => {
            if (!prev) return prev;
            const nextRequests = prev.requests.filter((r) => r.id !== id);
            const approved = nextRequests.filter((r) => r.status === "APPROVED").length;
            const pendingReview = nextRequests.filter((r) => r.status !== "APPROVED" && r.status !== "REJECTED").length;
            const centresNotified = nextRequests.filter((r) => r.centreNotified).length;
            return {
              ...prev,
              summary: { totalRequests: nextRequests.length, approved, pendingReview, centresNotified },
              requests: nextRequests,
            };
          });
          setDeleteTarget(null);
          pushToast(isBn ? "ডেমো প্রিভিউ: আবেদন মুছে ফেলা হয়েছে (রিফ্রেশে রিসেট হবে)।" : "Demo preview: request removed (resets on refresh).", "info");
          return;
        }
        pushToast(apiErr ? apiErr.message : "Delete failed", "error");
      }
    } else {
      try {
        await apiRequest(`/api/v1/admin/stories/${id}`, { method: "DELETE" });
        pushToast("Story deleted.", "warning");
        setDeleteTarget(null);
        await load();
      } catch (err) {
        const apiErr = err instanceof ApiClientError ? err : null;
        if (user?.demoAccount && apiErr && apiErr.status === 403) {
          setStories((prev) => prev.filter((item) => item.id !== id));
          setDeleteTarget(null);
          pushToast(isBn ? "ডেমো প্রিভিউ: গল্প মুছে ফেলা হয়েছে (রিফ্রেশে রিসেট হবে)।" : "Demo preview: story removed (resets on refresh).", "info");
          return;
        }
        pushToast(apiErr ? apiErr.message : "Delete failed.", "error");
      }
    }
  };

  const exportCsv = () => {
    if (!data) return;
    const rows = [
      ["Exam", "Subject", "Centre", "Status", "ExtraTimeMin", "CentreNotified"].join(","),
      ...data.requests.map((r) => [r.examName, r.subject, r.centreName, r.status, r.extraTimeMinutes, r.centreNotified].map((v) => `"${safeCsv(v).replace(/"/g, '""')}"`).join(",")),
    ].join("\n");
    const blob = new Blob([rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "shrutisathi-report.csv";
    a.click();
    URL.revokeObjectURL(url);
    pushToast("Report exported as CSV.", "success");
  };

  const titles: Record<string, { bn: string; en: string }> = {
    overview: { bn: "ওভারভিউ", en: "Overview" },
    analytics: { bn: "রিপোর্ট", en: "Reports" },
    review: { bn: "রিভিউ", en: "Reviews" },
    users: { bn: "ইউজার", en: "Users" },
    requests: { bn: "রিকোয়েস্ট", en: "Requests" },
    activity: { bn: "অ্যাক্টিভিটি লগ", en: "Activity Log" },
    sos: { bn: "SOS আগ্রহ", en: "SOS Interests" },
    stories: { bn: "সফলতার গল্প", en: "Success Stories" },
  };
  const currentTitle = titles[view] ?? titles.overview;

  if (authLoading || loading) {
    return <DashboardShell title={isBn ? currentTitle.bn : currentTitle.en}><DashboardSkeleton /></DashboardShell>;
  }

  if (!user || (user.role !== "AUTHORITY" && user.role !== "ADMIN")) {
    return (
      <DashboardShell title={isBn ? "কর্তৃপক্ষ কনসোল" : "Executive Console"}>
        <div className="saas-card mx-auto max-w-md p-10 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-[var(--color-warning)]" aria-hidden="true" />
          <h2 className="mt-4 text-xl font-bold">{isBn ? "কর্তৃপক্ষ / অ্যাডমিন অ্যাক্সেস লাগবে" : "Authority / Admin Access Required"}</h2>
          {user ? (
            <>
              <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
                {isBn ? "আপনি অন্য ভূমিকায় লগইন আছেন। আপনার ড্যাশবোর্ড আলাদা।" : "You are signed in with a different role. Your dashboard is separate."}
              </p>
              <Link href={user.role === "SCRIBE" ? "/scribe" : "/examinee"} className="btn-primary mt-6">
                {isBn ? "আমার ড্যাশবোর্ড খুলুন" : "Open My Dashboard"}
              </Link>
            </>
          ) : (
            <Link href="/login" className="btn-primary mt-6">{isBn ? "লগইন করুন" : "Sign in"}</Link>
          )}
        </div>
        <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        isBn={isBn}
        title={
          deleteTarget?.kind === "USER"
            ? isBn ? "ইউজার মুছুন" : "Delete user account"
            : deleteTarget?.kind === "REQUEST"
              ? isBn ? "আবেদন মুছুন" : "Delete examination request"
              : isBn ? "গল্প মুছুন" : "Delete story"
        }
        itemLabel={deleteTarget?.label ?? ""}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={executeConfirmedDelete}
      />
    </DashboardShell>
    );
  }

  const totalReq = Math.max(1, data?.summary.totalRequests ?? 1);
  const approvedCount = data?.summary.approved ?? 0;
  const pendingCount = data?.summary.pendingReview ?? 0;
  const rejectedCount = (data?.requests ?? []).filter((r) => r.status === "REJECTED").length;
  const notifiedCount = data?.summary.centresNotified ?? 0;

  const examineeCount = users.filter((u) => u.role === "EXAMINEE").length;
  const scribeCount = users.filter((u) => u.role === "SCRIBE").length;
  const staffCount = users.filter((u) => u.role === "AUTHORITY" || u.role === "ADMIN").length;
  const blockedCount = users.filter((u) => u.blocked).length;
  const verifiedUsersCount = users.filter((u) => u.verified).length;

  const filteredRequests = (data?.requests ?? []).filter((r) => {
    const q = reqQuery.trim().toLowerCase();
    const matchQ = !q || r.subject.toLowerCase().includes(q) || r.centreName.toLowerCase().includes(q) || r.examName.toLowerCase().includes(q);
    if (!matchQ) return false;
    return reqFilter === "ALL" || r.status === reqFilter;
  });

  // Real counts only: audit events bucketed by calendar day (last 7 days).
  const trendPoints = Array.from({ length: 7 }, (_, i) => {
    const day = new Date();
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() - (6 - i));
    const next = new Date(day);
    next.setDate(next.getDate() + 1);
    const value = logs.filter((l) => {
      const at = new Date(l.createdAt).getTime();
      return at >= day.getTime() && at < next.getTime();
    }).length;
    return {
      label: day.toLocaleDateString(isBn ? "bn-BD" : "en-GB", { weekday: "short" }),
      value,
    };
  });

  const exportUsersCsv = () => {
    const rows = [
      ["FullName", "Email", "Role", "Verified", "Blocked"].join(","),
      ...users.map((u) => [u.fullName, u.email, u.role, u.verified, u.blocked].map((v) => `"${safeCsv(v).replace(/"/g, '""')}"`).join(",")),
    ].join("\n");
    const blob = new Blob([rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "shrutisathi-users.csv";
    a.click();
    URL.revokeObjectURL(url);
    pushToast("Users exported as CSV.", "success");
  };

  const openDecisionModal = (m: AuthorityDashboardDto["requests"][0]["matches"][0], r: AuthorityDashboardDto["requests"][0], decision: "APPROVED" | "REJECTED") => {
    setDecisionModal({ matchId: m.id, decision, examLevel: r.examLevel, safeguardingCleared: m.safeguardingCleared, slotType: m.slotType });
    if (decision === "APPROVED") {
      setReason(`Policy 2025 verified for ${r.examLevel}; ${m.slotType} scribe approved.`);
    } else if (!m.safeguardingCleared) {
      setReason("Safeguarding check incomplete: guardian consent is still pending.");
    } else {
      setReason(`Ineligible under Policy 2025 for ${r.examLevel} examination level.`);
    }
  };

  const filteredUsers = users.filter((u) => {
    const q = userQuery.trim().toLowerCase();
    const matchesQ = !q || u.fullName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    if (!matchesQ) return false;
    if (userFilter === "EXAMINEE") return u.role === "EXAMINEE";
    if (userFilter === "SCRIBE") return u.role === "SCRIBE";
    if (userFilter === "STAFF") return u.role === "AUTHORITY" || u.role === "ADMIN";
    if (userFilter === "BLOCKED") return u.blocked;
    return true;
  });

  const logActors = Array.from(new Set(logs.map((l) => l.actorEmail))).sort();
  const signInCount = logs.filter((l) => logCategory(l.action) === "AUTH").length;
  const destructiveCount = logs.filter((l) => logCategory(l.action) === "DESTRUCTIVE").length;
  const adminActionCount = logs.filter((l) => logCategory(l.action) === "ADMIN").length;
  const requestActionCount = logs.filter((l) => logCategory(l.action) === "REQUEST").length;
  const changesCount = logs.filter((l) => l.action.includes("UPDATE") || l.action.includes("APPROV") || l.action.includes("CREAT") || l.action.includes("NOTIF")).length;

  const filteredLogs = logs.filter((l) => {
    if (logActor !== "ALL" && l.actorEmail !== logActor) return false;
    if (logFilter !== "ALL" && logCategory(l.action) !== logFilter) return false;
    const q = logQuery.trim().toLowerCase();
    return !q || l.action.toLowerCase().includes(q) || l.actorEmail.toLowerCase().includes(q) || l.details.toLowerCase().includes(q);
  });

  const exportLogsCsv = () => {
    const rows = [
      ["Time", "Actor", "Action", "ResourceType", "Details"].join(","),
      ...filteredLogs.map((l) =>
        [new Date(l.createdAt).toISOString(), l.actorEmail, l.action, l.resourceType, l.details]
          .map((v) => `"${safeCsv(v).replace(/"/g, '""')}"`)
          .join(","),
      ),
    ].join("\n");
    const blob = new Blob([rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "shrutisathi-activity-log.csv";
    a.click();
    URL.revokeObjectURL(url);
    pushToast("Activity log exported as CSV.", "success");
  };

  const actorRoleMap = new Map(users.map((u) => [u.email, u.role]));

  return (
    <DashboardShell title={isBn ? currentTitle.bn : currentTitle.en}>
      {data && (
        <div className="space-y-6">
          {view === "overview" && data.summary.pendingReview > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] px-5 py-3">
              <div className="flex items-center gap-2.5 text-sm font-semibold">
                <ShieldAlert className="h-4 w-4 shrink-0 text-[var(--color-warning)]" />
                <span>{data.summary.pendingReview} {isBn ? "টি রিভিউ বাকি" : "pending review"}</span>
              </div>
              <Link href="/authority?view=review" className="btn-primary px-4 py-1.5 text-xs">
                {isBn ? "রিভিউ খুলুন" : "Open Reviews"}
              </Link>
            </div>
          )}

          {/* Global KPI Row */}
          <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="saas-card flex flex-col justify-between p-5">
              <div className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">{isBn ? "আবেদন" : "Requests"}</div>
              <div className="mt-2 text-3xl font-bold">{data.summary.totalRequests}</div>
            </div>
            <div className="saas-card flex flex-col justify-between p-5">
              <div className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">{isBn ? "বাকি" : "Pending"}</div>
              <div className="mt-2 text-3xl font-bold text-[var(--color-warning)]">{data.summary.pendingReview}</div>
            </div>
            <div className="saas-card flex flex-col justify-between p-5">
              <div className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">{isBn ? "অনুমোদিত" : "Approved"}</div>
              <div className="mt-2 text-3xl font-bold text-[var(--color-success)]">{data.summary.approved}</div>
            </div>
            <div className="saas-card flex flex-col justify-between p-5">
              <div className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">{isAdmin ? (isBn ? "ইউজার" : "Users") : isBn ? "কেন্দ্রে জানানো" : "Notified"}</div>
              <div className="mt-2 flex items-baseline gap-2 text-3xl font-bold text-[var(--color-brand-primary)]">
                <span>{isAdmin ? users.length : data.summary.centresNotified}</span>
                {isAdmin && blockedCount > 0 && (
                  <span className="text-xs font-semibold text-[var(--color-danger)]">{blockedCount} blocked</span>
                )}
              </div>
            </div>
          </section>

          {/* VIEW: OVERVIEW (Live Ops — zero duplicate charts with Reports) */}
          {view === "overview" && (
            <div className="space-y-6">
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <TrendAreaChart
                    title={isBn ? "প্রতিদিনের অ্যাক্টিভিটি" : "Daily activity"}
                    subtitle={isBn ? "অ্যাক্টিভিটি লগ থেকে আসল সংখ্যা (শেষ ৭ দিন)" : "Real counts from the activity log (last 7 days)"}
                    points={trendPoints}
                  />
                </div>
                <section className="saas-card min-w-0 p-6 lg:col-span-5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-bold">{isBn ? "দ্রুত কাজ" : "Quick Actions"}</h2>
                    <span className="status-badge status-success">{isAdmin ? "Admin" : "Authority"}</span>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <Link href="/authority?view=review" className="flex items-center gap-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-3.5 transition hover:border-[var(--color-brand-primary)]">
                      <ClipboardCheck className="h-4 w-4 shrink-0 text-[var(--color-brand-primary)]" />
                      <span className="text-sm font-semibold">{isBn ? "রিভিউ" : "Reviews"}</span>
                    </Link>
                    <Link href="/authority?view=analytics" className="flex items-center gap-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-3.5 transition hover:border-[var(--color-brand-primary)]">
                      <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--color-brand-accent)]" />
                      <span className="text-sm font-semibold">{isBn ? "রিপোর্ট" : "Reports"}</span>
                    </Link>
                    {isAdmin && (
                      <Link href="/authority?view=users" className="flex items-center gap-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-3.5 transition hover:border-[var(--color-brand-primary)]">
                        <Users className="h-4 w-4 shrink-0 text-[var(--color-brand-primary)]" />
                        <span className="text-sm font-semibold">{isBn ? "ইউজার" : "Users"}</span>
                      </Link>
                    )}
                    <Link href="/authority?view=activity" className="flex items-center gap-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-3.5 transition hover:border-[var(--color-brand-primary)]">
                      <Activity className="h-4 w-4 shrink-0 text-[var(--color-brand-accent)]" />
                      <span className="text-sm font-semibold">{isBn ? "অ্যাক্টিভিটি লগ" : "Activity Log"}</span>
                    </Link>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-3 text-center text-xs">
                    <div>
                      <div className="text-[10px] font-semibold uppercase text-[var(--color-text-muted)]">Policy</div>
                      <div className="mt-0.5 font-bold">2025</div>
                    </div>
                    <div>
                      <div className="text-[10px] font-semibold uppercase text-[var(--color-text-muted)]">SSC Max</div>
                      <div className="mt-0.5 font-bold">Class 8</div>
                    </div>
                    <div>
                      <div className="text-[10px] font-semibold uppercase text-[var(--color-text-muted)]">Extra</div>
                      <div className="mt-0.5 font-bold">15m/hr</div>
                    </div>
                  </div>
                </section>
              </div>

              <div className="grid gap-6 lg:grid-cols-12">
                {/* Live Requests Snapshot */}
                <section className="saas-card min-w-0 overflow-x-auto p-5 lg:col-span-7">
                  <div className="flex items-center justify-between gap-2 pb-3">
                    <h2 className="text-base font-bold">{isBn ? "সক্রিয় আবেদন" : "Active Requests"}</h2>
                    <Link href={isAdmin ? "/authority?view=requests" : "/authority?view=review"} className="text-xs font-semibold text-[var(--color-brand-primary)] hover:underline">{isBn ? "পরিচালনা →" : "Manage →"}</Link>
                  </div>
                  <table className="w-full min-w-[420px] text-left text-xs">
                    <thead className="border-b border-[var(--color-border)] text-[10px] uppercase text-[var(--color-text-muted)]">
                      <tr>
                        <th className="py-2 pr-3">Subject</th>
                        <th className="py-2 pr-3">Level</th>
                        <th className="py-2 pr-3">Extra</th>
                        <th className="py-2 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--color-border)]">
                      {data.requests.slice(0, 5).map((r) => (
                        <tr key={r.id}>
                          <td className="py-2.5 pr-3 font-semibold">{r.subject}</td>
                          <td className="py-2.5 pr-3 text-[var(--color-text-secondary)]">{r.examLevel}</td>
                          <td className="py-2.5 pr-3 font-mono">+{r.extraTimeMinutes}m</td>
                          <td className="py-2.5 text-right"><span className="status-badge status-warning text-[10px]">{r.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>

                {/* Recent Activity */}
                <section className="saas-card min-w-0 p-5 lg:col-span-5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-bold">{isBn ? "সাম্প্রতিক অ্যাক্টিভিটি" : "Recent Activity"}</h2>
                    <Link href="/authority?view=activity" className="whitespace-nowrap text-xs font-semibold text-[var(--color-brand-primary)] hover:underline">
                      {isBn ? "সব দেখুন →" : "View all →"}
                    </Link>
                  </div>
                  <ul className="mt-3 space-y-2">
                    {logs.slice(0, 5).map((l) => {
                      const target = logDeepLink(l, isAdmin);
                      return (
                        <li
                          key={l.id}
                          role="link"
                          tabIndex={0}
                          onClick={() => router.push(target.href)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              router.push(target.href);
                            }
                          }}
                          className="cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2 transition hover:border-[var(--color-brand-primary)]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className={`status-badge ${actionBadgeClass(l.action)} text-[10px]`}>
                              {shortActionLabel(l.action)}
                            </span>
                            <span className="shrink-0 font-mono text-[10px] text-[var(--color-text-muted)]">
                              {new Date(l.createdAt).toLocaleDateString(isBn ? "bn-BD" : "en-GB")}
                            </span>
                          </div>
                          <div className="mt-1 truncate text-xs text-[var(--color-text-secondary)]">{l.actorEmail}</div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              </div>
            </div>
          )}

          {/* VIEW: REPORTS & ANALYTICS (Unique Deep Charts & Export Table) */}
          {view === "analytics" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  <span className="status-badge status-success">Approval Rate: {Math.round((approvedCount / totalReq) * 100)}%</span>
                  <span className="status-badge status-warning">Verified Accounts: {users.length ? Math.round((verifiedUsersCount / users.length) * 100) : 0}%</span>
                  <span className="status-badge border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)]">Audit Events: {logs.length}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {isAdmin && (
                    <button type="button" onClick={exportUsersCsv} className="btn-secondary text-xs">
                      <Download className="h-4 w-4" /> Users CSV
                    </button>
                  )}
                  <button type="button" onClick={exportCsv} className="btn-primary text-xs">
                    <Download className="h-4 w-4" /> Requests CSV
                  </button>
                  <button type="button" onClick={() => window.print()} className="btn-secondary text-xs no-print">
                    Print
                  </button>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <StatusBarChart
                    title="Workflow Pipeline Counts"
                    data={[
                      { label: "Total", value: data.summary.totalRequests, color: "var(--color-brand-primary)" },
                      { label: "Pending", value: pendingCount, color: "var(--color-warning)" },
                      { label: "Approved", value: approvedCount, color: "var(--color-success)" },
                      { label: "Notified", value: notifiedCount, color: "var(--color-brand-accent)" },
                    ]}
                  />
                </div>
                <div className="lg:col-span-5">
                  <DonutRingChart
                    title="Request Status Share"
                    centerValue={`${Math.round((approvedCount / totalReq) * 100)}%`}
                    centerLabel="Approved"
                    segments={[
                      { label: "Approved", value: approvedCount, color: "var(--color-success)" },
                      { label: "Pending", value: pendingCount, color: "var(--color-warning)" },
                      { label: "Rejected", value: rejectedCount, color: "var(--color-danger)" },
                    ]}
                  />
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-12">
                <div className="lg:col-span-6">
                  <HorizontalMeterList
                    title="Account & RBAC Breakdown"
                    total={Math.max(1, users.length)}
                    items={[
                      { label: "Examinees", value: examineeCount, color: "var(--color-brand-primary)" },
                      { label: "Scribes", value: scribeCount, color: "var(--color-brand-secondary)" },
                      { label: "Authority / Admin", value: staffCount, color: "var(--color-brand-accent)" },
                      { label: "Verified Users", value: verifiedUsersCount, color: "var(--color-success)" },
                      { label: "Blocked Accounts", value: blockedCount, color: "var(--color-danger)" },
                    ]}
                  />
                </div>
                <section className="saas-card overflow-x-auto p-5 lg:col-span-6">
                  <h3 className="text-sm font-bold text-[var(--color-text-primary)]">Exam Summary Report</h3>
                  <table className="mt-3 w-full text-left text-xs">
                    <thead className="border-b border-[var(--color-border)] text-[10px] uppercase text-[var(--color-text-muted)]">
                      <tr>
                        <th className="py-2 pr-2">Level</th>
                        <th className="py-2 pr-2">Subject</th>
                        <th className="py-2 pr-2">Extra</th>
                        <th className="py-2 text-right">Centre</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--color-border)]">
                      {data.requests.map((r) => (
                        <tr key={r.id}>
                          <td className="py-2.5 pr-2 font-semibold">{r.examLevel}</td>
                          <td className="py-2.5 pr-2 text-[var(--color-text-secondary)]">{r.subject}</td>
                          <td className="py-2.5 pr-2 font-mono">+{r.extraTimeMinutes}m</td>
                          <td className="py-2.5 text-right">
                            <span className={`status-badge text-[10px] ${r.centreNotified ? "status-success" : "status-warning"}`}>
                              {r.centreNotified ? "Notified" : "Pending"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              </div>
            </div>
          )}

          {/* VIEW: REVIEWS (Clean & balanced with clear workflow gating) */}
          {view === "review" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                {user.demoAccount ? (
                  <p className="rounded-xl border border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] px-3 py-1.5 text-xs text-[var(--color-warning)]">
                    {isBn
                      ? "ডেমো মোড: সব অ্যাকশন কাজ করবে; রিফ্রেশ বা লগআউট করলে আগের অবস্থায় ফিরে যাবে।"
                      : "Demo mode: actions run interactively in-session and reset cleanly on refresh or logout."}
                  </p>
                ) : (
                  <div />
                )}
                <button type="button" onClick={() => setBlindMode(!blindMode)} className="btn-secondary px-3.5 py-1.5 text-xs">
                  {blindMode ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  <span>{blindMode ? (isBn ? "ব্লাইন্ড মোড চালু" : "Blind Mode ON") : isBn ? "ব্লাইন্ড মোড" : "Blind Mode"}</span>
                </button>
              </div>
              <div className="saas-card overflow-x-auto">
                <table className="w-full min-w-[860px] text-left text-xs">
                  <thead className="border-b border-[var(--color-border)] bg-[var(--color-bg-elevated)] text-[11px] uppercase text-[var(--color-text-muted)]">
                    <tr>
                      <th className="px-4 py-3">{isBn ? "পরীক্ষা" : "Exam"}</th>
                      <th className="px-4 py-3">{isBn ? "পরীক্ষার্থী" : "Examinee"}</th>
                      <th className="px-4 py-3">{isBn ? "শ্রুতিলিপিকার" : "Scribe"}</th>
                      <th className="px-4 py-3">{isBn ? "ধরন ও অবস্থা" : "Slot & Status"}</th>
                      <th className="px-4 py-3">{isBn ? "সিদ্ধান্ত" : "Decision"}</th>
                      <th className="px-4 py-3 text-right">{isBn ? "কাজ" : "Actions"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border)]">
                    {data.requests.flatMap((r, i) =>
                      r.matches.map((m) => (
                        <tr key={m.id} className="hover:bg-[var(--color-surface-hover)]">
                          <td className="px-4 py-3.5">
                            <div className="font-semibold text-[var(--color-text-primary)]">{r.subject}</div>
                            <div className="text-[11px] text-[var(--color-text-muted)]">{r.examLevel} • +{r.extraTimeMinutes}m</div>
                          </td>
                          <td className="px-4 py-3.5 text-[var(--color-text-secondary)]">
                            {blindMode ? `Candidate #${i + 1}` : r.examineeName}
                          </td>
                          <td className="px-4 py-3.5 font-medium text-[var(--color-text-primary)]">
                            {blindMode ? `Scribe (${m.slotType})` : m.scribeName}
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded-full bg-[var(--color-bg-elevated)] px-2.5 py-0.5 text-[10px] font-semibold">
                                {m.slotType}
                              </span>
                              <span className={`status-badge text-[10px] ${m.status === "WITHDRAWN" || m.status === "REJECTED" ? "status-danger" : m.status === "ACCEPTED" || m.status === "APPROVED" ? "status-success" : "status-warning"}`}>
                                {m.status}
                              </span>
                              {m.safeguardingRequired && (
                                <span className={`status-badge text-[10px] ${m.safeguardingCleared ? "status-success" : "status-warning"}`}>
                                  {m.safeguardingCleared ? (isBn ? "সম্মতি ✓" : "Consent ✓") : (isBn ? "সম্মতি বাকি" : "Consent pending")}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <span className={`status-badge ${m.authorityDecision === "APPROVED" ? "status-success" : m.authorityDecision === "REJECTED" ? "status-danger" : "status-warning"}`}>
                              {m.authorityDecision}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5 text-right">
                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => openDecisionModal(m, r, "APPROVED")}
                                className="btn-primary px-3 py-1.5 text-xs"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" /> {isBn ? "অনুমোদন" : "Approve"}
                              </button>
                              <button
                                type="button"
                                onClick={() => openDecisionModal(m, r, "REJECTED")}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--color-danger)] transition hover:opacity-90"
                              >
                                <XCircle className="h-3.5 w-3.5" /> {isBn ? "প্রত্যাখ্যান" : "Reject"}
                              </button>
                              {isAdmin && m.safeguardingRequired && !m.safeguardingCleared && (
                                <button type="button" onClick={() => void sendSimulatedGuardianSms(m.id)} className="btn-secondary px-2.5 py-1.5 text-[11px]">
                                  {isBn ? "সিমুলেটেড অভিভাবক SMS (ডেমো)" : "Simulated guardian SMS (demo)"}
                                </button>
                              )}
                              {r.status==="APPROVED" && m.slotType==="PRIMARY" && m.status==="APPROVED" &&
                                <button type="button" className="btn-secondary px-2.5 py-1.5 text-[11px]" onClick={()=>void exportPass(r.id)}>
                                  <Download size={14}/>{isBn?"QR পাস":"QR pass"}
                                </button>}
                              <button type="button" disabled={r.centreNotified || r.status!=="APPROVED"} onClick={() => void notifyCentre(r.id)} title={r.centreNotified ? (isBn ? "জানানো হয়েছে" : "Notified") : r.status !== "APPROVED" ? (isBn ? "আগে অনুমোদন করুন" : "Approve primary scribe first") : isBn ? "কেন্দ্রে জানান" : "Notify centre"} aria-label={r.centreNotified ? (isBn ? "কেন্দ্রে জানানো হয়েছে" : "Centre notified") : isBn ? "কেন্দ্রে জানান" : "Notify centre"} className="btn-secondary px-2.5 py-1.5 text-[11px] disabled:opacity-45">
                                <Bell className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      )),
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {isAdmin && Object.keys(consentSms).length > 0 && view === "review" && (
            <div className="saas-card space-y-2 p-4 text-xs">
              <p className="font-bold">{isBn ? "সিমুলেটেড অভিভাবক SMS (ডেমো) — শুধু অ্যাডমিন" : "Simulated guardian SMS (demo) — admin only"}</p>
              {Object.entries(consentSms).map(([matchId, res]) => (
                <p key={matchId} className="text-[var(--color-text-secondary)]">
                  {res.simulatedSmsNotice ?? (isBn ? "সিমুলেটেড বার্তা তৈরি হয়েছে; আসল SMS পাঠানো হয়নি।" : "Simulated message created; no real SMS was sent.")}{" "}
                  {res.consentUrl && (
                    <Link href={res.consentUrl.replace(/^https?:\/\/[^/]+/, "")} className="font-bold text-[var(--color-brand-primary)] underline">
                      {isBn ? "সম্মতির পেজ খুলুন (ডেমো)" : "Open consent page (demo)"}
                    </Link>
                  )}
                </p>
              ))}
            </div>
          )}

          {/* VIEW: USERS & RBAC (NoteLagbe-style Search + Chips + Edit/Block/Delete) */}
          {view === "users" && isAdmin && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative w-full max-w-sm">
                  <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[var(--color-text-muted)]" />
                  <input value={userQuery} onChange={(e) => setUserQuery(e.target.value)} placeholder="Search by name or email..." className="input-field pl-10 text-sm" />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(["ALL", "EXAMINEE", "SCRIBE", "STAFF", "BLOCKED"] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setUserFilter(f)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                        userFilter === f ? "bg-[var(--color-brand-primary)] text-[var(--color-brand-primary-text)]" : "border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-text-secondary)]"
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div className="saas-card overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="border-b border-[var(--color-border)] bg-[var(--color-bg-elevated)] text-xs uppercase text-[var(--color-text-muted)]">
                    <tr>
                      <th className="px-4 py-3">User Account</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3">Role</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border)]">
                    {filteredUsers.map((u) => (
                      <tr key={u.id} className="hover:bg-[var(--color-surface-hover)]">
                        <td className="px-4 py-3">
                          <div className="font-semibold">{u.fullName}</div>
                          <div className="text-xs text-[var(--color-text-muted)]">{u.phoneMasked}</div>
                        </td>
                        <td className="px-4 py-3 text-xs text-[var(--color-text-secondary)]">
                          {u.email}
                        </td>
                        <td className="px-4 py-3">
                          <select
                            aria-label={`Role for ${u.email}`}
                            value={u.role}
                            disabled={u.id === user.id || (u.demoAccount && !user.demoAccount)}
                            onChange={(e) => void changeUserRole(u, e.target.value as AdminUserDto["role"])}
                            className="rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] px-2.5 py-1 text-xs font-semibold text-[var(--color-text-primary)] outline-none transition focus:border-[var(--color-brand-primary)] disabled:opacity-55"
                          >
                            <option value="EXAMINEE">EXAMINEE</option>
                            <option value="SCRIBE">SCRIBE</option>
                            <option value="AUTHORITY">AUTHORITY</option>
                            <option value="ADMIN">ADMIN</option>
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`status-badge ${u.blocked ? "status-danger" : u.verified ? "status-success" : "status-warning"}`}>
                            {u.blocked ? "Blocked" : u.verified ? "Active" : "Pending"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          {u.demoAccount && !user.demoAccount && (
                            <span className="status-badge status-warning mr-1.5 text-[9px]" title={isBn ? "ডেমো অ্যাকাউন্ট সুরক্ষিত" : "Demo account protected"}>
                              {isBn ? "ডেমো সুরক্ষিত" : "Demo protected"}
                            </span>
                          )}
                          <button
                            type="button"
                            disabled={u.demoAccount && !user.demoAccount}
                            onClick={() => setEditingUser({ ...u })}
                            title={u.demoAccount && !user.demoAccount ? "Demo account protected" : "Edit user"}
                            className="btn-secondary mr-1.5 px-2.5 py-1 text-xs disabled:opacity-40"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={u.id === user.id || (u.demoAccount && !user.demoAccount)}
                            onClick={() => void toggleBlock(u)}
                            title={u.blocked ? "Unblock user" : "Block user"}
                            className="btn-secondary mr-1.5 px-2.5 py-1 text-xs text-[var(--color-warning)] disabled:opacity-40"
                          >
                            <Ban className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={u.id === user.id || (u.demoAccount && !user.demoAccount)}
                            onClick={() => void deleteUser(u.id, u.email)}
                            title="Delete user"
                            className="rounded-lg border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--color-danger)] disabled:opacity-40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* VIEW: REQUESTS (Search + Filter + Edit) */}
          {view === "requests" && isAdmin && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative w-full max-w-sm">
                  <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[var(--color-text-muted)]" />
                  <input value={reqQuery} onChange={(e) => setReqQuery(e.target.value)} placeholder="Search subject, exam or centre..." className="input-field pl-10 text-sm" />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {["ALL", "SUBMITTED", "MATCHING", "AUTHORITY_REVIEW", "APPROVED", "REJECTED"].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setReqFilter(st)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                        reqFilter === st
                          ? "bg-[var(--color-brand-primary)] text-[var(--color-brand-primary-text)]"
                          : "border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-text-secondary)]"
                      }`}
                    >
                      {st === "ALL" ? "All" : st.replace(/_/g, " ")}
                    </button>
                  ))}
                </div>
              </div>
              <div className="saas-card overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-xs">
                  <thead className="border-b border-[var(--color-border)] bg-[var(--color-bg-elevated)] text-[11px] uppercase text-[var(--color-text-muted)]">
                    <tr>
                      <th className="px-4 py-3">Subject</th>
                      <th className="px-4 py-3">Level</th>
                      <th className="px-4 py-3">Centre</th>
                      <th className="px-4 py-3">Extra</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border)]">
                    {filteredRequests.length === 0 ? (
                      <tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-[var(--color-text-muted)]">No matching requests.</td></tr>
                    ) : (
                      filteredRequests.map((r) => (
                        <tr key={r.id} className="hover:bg-[var(--color-surface-hover)]">
                          <td className="px-4 py-3.5 font-semibold text-[var(--color-text-primary)]">{r.subject}</td>
                          <td className="px-4 py-3.5 text-[var(--color-text-secondary)]">{r.examLevel}</td>
                          <td className="px-4 py-3.5 text-[var(--color-text-secondary)]">{r.centreName}</td>
                          <td className="px-4 py-3.5 font-mono text-[var(--color-text-secondary)]">+{r.extraTimeMinutes}m</td>
                          <td className="px-4 py-3.5"><span className="status-badge status-warning">{r.status}</span></td>
                          <td className="whitespace-nowrap px-4 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => setEditingReq({
                                id: r.id,
                                examName: r.examName,
                                examLevel: r.examLevel,
                                subject: r.subject,
                                status: r.status,
                                centreName: r.centreName,
                                extraTimeMinutes: r.extraTimeMinutes,
                              })}
                              className="btn-secondary mr-1.5 px-2.5 py-1 text-[11px]"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button type="button" onClick={() => deleteReq(r.id, `${r.examLevel} • ${r.subject}`)} className="rounded-lg border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] px-2.5 py-1 text-[11px] font-semibold text-[var(--color-danger)]">
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* VIEW: ADMIN-MANAGED SUCCESS STORIES (Toolbar + Cards + Popup Modal) */}
          {view === "stories" && isAdmin && (
            <section className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2.5">
                  <div className="relative w-full max-w-sm">
                    <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[var(--color-text-muted)]" />
                    <input
                      value={storyQuery}
                      onChange={(e) => setStoryQuery(e.target.value)}
                      placeholder={isBn ? "গল্প, ব্যাজ বা পরিচিতি খুঁজুন..." : "Search badge, quote, or author..."}
                      className="input-field pl-10 text-sm"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(["ALL", "PUBLISHED", "DRAFT"] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setStoryFilter(f)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                          storyFilter === f
                            ? "bg-[var(--color-brand-primary)] text-[var(--color-brand-primary-text)]"
                            : "border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-text-secondary)]"
                        }`}
                      >
                        {f === "ALL" ? "All" : f === "PUBLISHED" ? "Published" : "Draft"}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setStoryForm({
                      initials: "SS", badge: "", quote: "", authorMeta: "",
                      accent: "FOREST", published: true, synthetic: true, sortOrder: stories.length + 1,
                    });
                    setStoryModalOpen(true);
                  }}
                  className="btn-primary shrink-0 px-4 py-2 text-xs"
                >
                  + {isBn ? "নতুন গল্প" : "Add Story"}
                </button>
              </div>

              {storyModalOpen && (
                <div
                  className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="story-modal-title"
                >
                  <div ref={storyModalTrap} tabIndex={-1} className="saas-card w-full max-w-xl p-6 shadow-2xl">
                    <div className="flex items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
                      <h2 id="story-modal-title" className="text-base font-bold">
                        {storyForm.id ? (isBn ? "গল্প সম্পাদনা করুন" : "Edit story") : (isBn ? "নতুন গল্প যোগ করুন" : "Add new story")}
                      </h2>
                      <button
                        type="button"
                        onClick={() => setStoryModalOpen(false)}
                        className="rounded-lg p-1.5 text-[var(--color-text-muted)] hover:bg-[var(--color-bg-elevated)] hover:text-[var(--color-text-primary)]"
                        aria-label="Close"
                      >
                        <XCircle className="h-5 w-5" />
                      </button>
                    </div>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        setStoryBusy(true);
                        try {
                          const url = storyForm.id ? `/api/v1/admin/stories/${storyForm.id}` : "/api/v1/admin/stories";
                          await apiRequest(url, {
                            method: storyForm.id ? "PATCH" : "POST",
                            body: JSON.stringify({
                              initials: storyForm.initials,
                              badge: storyForm.badge,
                              quote: storyForm.quote,
                              authorMeta: storyForm.authorMeta,
                              accent: storyForm.accent,
                              published: storyForm.published,
                              synthetic: storyForm.synthetic,
                              sortOrder: Number(storyForm.sortOrder) || 0,
                            }),
                          });
                          pushToast(storyForm.id ? "Story updated." : "Story published.", "success");
                          setStoryModalOpen(false);
                          await load();
                        } catch (err) {
                          pushToast(err instanceof ApiClientError ? err.message : "Could not save story.", "error");
                        } finally {
                          setStoryBusy(false);
                        }
                      }}
                      className="mt-4 grid gap-4 sm:grid-cols-2"
                    >
                      <label className="text-xs font-semibold">
                        {isBn ? "মনোগ্রাম (২ অক্ষর)" : "Initials"}
                        <input required maxLength={4} value={storyForm.initials} onChange={(e) => setStoryForm({ ...storyForm, initials: e.target.value })} className="input-field mt-1" />
                      </label>
                      <label className="text-xs font-semibold">
                        {isBn ? "ব্যাজ" : "Badge"}
                        <input required maxLength={64} placeholder="SSC Examinee" value={storyForm.badge} onChange={(e) => setStoryForm({ ...storyForm, badge: e.target.value })} className="input-field mt-1" />
                      </label>
                      <label className="text-xs font-semibold">
                        {isBn ? "পরিচিতি" : "Author / Meta"}
                        <input required maxLength={160} placeholder="Examinee • Mirpur" value={storyForm.authorMeta} onChange={(e) => setStoryForm({ ...storyForm, authorMeta: e.target.value })} className="input-field mt-1" />
                      </label>
                      <div className="grid grid-cols-2 gap-2.5">
                        <label className="text-xs font-semibold">
                          {isBn ? "রং" : "Accent"}
                          <select value={storyForm.accent} onChange={(e) => setStoryForm({ ...storyForm, accent: e.target.value as "FOREST" | "MINT" | "MARIGOLD" })} className="input-field mt-1">
                            <option value="FOREST">Forest</option>
                            <option value="MINT">Mint</option>
                            <option value="MARIGOLD">Marigold</option>
                          </select>
                        </label>
                        <label className="text-xs font-semibold">
                          {isBn ? "ক্রম" : "Order"}
                          <input type="number" min={0} max={999} value={storyForm.sortOrder} onChange={(e) => setStoryForm({ ...storyForm, sortOrder: Number(e.target.value) })} className="input-field mt-1" />
                        </label>
                      </div>
                      <label className="text-xs font-semibold sm:col-span-2">
                        {isBn ? "উক্তি" : "Quote"}
                        <textarea required minLength={10} maxLength={500} rows={3} value={storyForm.quote} onChange={(e) => setStoryForm({ ...storyForm, quote: e.target.value })} className="input-field mt-1" />
                      </label>
                      <div className="flex flex-wrap gap-4 text-xs sm:col-span-2">
                        <label className="inline-flex items-center gap-2 font-semibold">
                          <input type="checkbox" checked={storyForm.published} onChange={(e) => setStoryForm({ ...storyForm, published: e.target.checked })} />
                          {isBn ? "পাবলিক পেজে দেখান" : "Published on homepage"}
                        </label>
                        <label className="inline-flex items-center gap-2 font-semibold">
                          <input type="checkbox" checked={storyForm.synthetic} onChange={(e) => setStoryForm({ ...storyForm, synthetic: e.target.checked })} />
                          {isBn ? "নমুনা/সিন্থেটিক চিহ্ন" : "Mark as sample/synthetic"}
                        </label>
                      </div>
                      <div className="flex justify-end gap-2 border-t border-[var(--color-border)] pt-4 sm:col-span-2">
                        <button type="button" onClick={() => setStoryModalOpen(false)} className="btn-secondary px-4 py-2 text-xs">
                          {isBn ? "বাতিল" : "Cancel"}
                        </button>
                        <button type="submit" disabled={storyBusy} className="btn-primary px-5 py-2 text-xs disabled:opacity-50">
                          {storyBusy ? "Saving..." : storyForm.id ? (isBn ? "আপডেট করুন" : "Update Story") : (isBn ? "সংরক্ষণ করুন" : "Save Story")}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {stories
                  .filter((s) => {
                    const q = storyQuery.trim().toLowerCase();
                    const matchQ = !q || s.badge.toLowerCase().includes(q) || s.quote.toLowerCase().includes(q) || s.authorMeta.toLowerCase().includes(q) || s.initials.toLowerCase().includes(q);
                    const matchF = storyFilter === "ALL" || (storyFilter === "PUBLISHED" ? s.published : !s.published);
                    return matchQ && matchF;
                  })
                  .map((s) => (
                  <div key={s.id} className="saas-card flex flex-col justify-between gap-4 p-5">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className={`inline-flex h-10 w-10 items-center justify-center rounded-xl text-xs font-extrabold ${
                          s.accent === "MARIGOLD"
                            ? "bg-[#f5b82e] text-[#0c1a17]"
                            : s.accent === "MINT"
                              ? "bg-[#1a4035] text-[#86d8a6]"
                              : "bg-[#0e5c45] text-[#f5b82e]"
                        }`}>
                          {s.initials}
                        </span>
                        <span className={`status-badge text-[10px] ${s.published ? "status-success" : "status-warning"}`}>
                          {s.published ? "Published" : "Draft"}
                        </span>
                      </div>
                      <div className="mt-3 text-xs font-semibold text-[var(--color-brand-primary)]">{s.badge}</div>
                      <p className="mt-1.5 text-sm leading-relaxed">“{s.quote}”</p>
                      <div className="mt-2 text-xs text-[var(--color-text-muted)]">{s.authorMeta} • #{s.sortOrder}</div>
                    </div>
                    <div className="flex flex-wrap gap-2 border-t border-[var(--color-border)] pt-3">
                      <button
                        type="button"
                        onClick={() => {
                          setStoryForm({
                            id: s.id, initials: s.initials, badge: s.badge, quote: s.quote,
                            authorMeta: s.authorMeta,
                            accent: (s.accent === "MINT" || s.accent === "MARIGOLD" ? s.accent : "FOREST"),
                            published: s.published, synthetic: s.synthetic, sortOrder: s.sortOrder,
                          });
                          setStoryModalOpen(true);
                        }}
                        className="btn-secondary px-3 py-1 text-xs"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> {isBn ? "এডিট" : "Edit"}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await apiRequest(`/api/v1/admin/stories/${s.id}`, {
                              method: "PATCH",
                              body: JSON.stringify({ published: !s.published }),
                            });
                            pushToast(s.published ? "Moved to draft." : "Published on homepage.", "success");
                            await load();
                          } catch (err) {
                            pushToast(err instanceof ApiClientError ? err.message : "Update failed.", "error");
                          }
                        }}
                        className="btn-secondary px-3 py-1 text-xs"
                      >
                        {s.published ? (isBn ? "লুকান" : "Hide") : (isBn ? "প্রকাশ করুন" : "Publish")}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ kind: "STORY", id: s.id, label: s.badge || s.authorMeta })}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] px-3 py-1 text-xs font-semibold text-[var(--color-danger)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> {isBn ? "মুছুন" : "Delete"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* VIEW: SOS VOLUNTEER INTERESTS (admin, synthetic demo data) */}
          {view === "sos" && isAdmin && (
            <section className="space-y-4">
              <div className="flex w-full flex-wrap items-center justify-between gap-3">
                <div className="relative min-w-[200px] flex-1 max-w-sm">
                  <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[var(--color-text-muted)]" />
                  <input
                    value={sosQuery}
                    onChange={(e) => setSosQuery(e.target.value)}
                    placeholder={isBn ? "নাম, প্রতিষ্ঠান বা এলাকা খুঁজুন..." : "Search name, school, or area..."}
                    className="input-field pl-10 text-sm"
                  />
                </div>
                <div className="flex shrink-0 flex-wrap gap-1.5">
                  {(["ALL", "PENDING_VERIFICATION", "VERIFIED"] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setSosFilter(f)}
                      className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${
                        sosFilter === f
                          ? "bg-[var(--color-brand-primary)] text-[var(--color-brand-primary-text)]"
                          : "border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-text-secondary)]"
                      }`}
                    >
                      {f === "ALL" ? "All" : f === "PENDING_VERIFICATION" ? "Pending" : "Verified"}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-text-muted)]">
                <span>
                  {isBn
                    ? "সিন্থেটিক ডেমো আগ্রহ — আসল SMS/বার্তা পাঠানো হয়নি, প্রতিস্থাপনের নিশ্চয়তা নেই।"
                    : "Synthetic demo interests — no real message was sent and no replacement is guaranteed."}
                </span>
                <Link href="/examinee" className="text-link font-semibold">
                  {isBn ? "SOS লিংক তৈরি করুন (/examinee) →" : "Create SOS link (/examinee) →"}
                </Link>
              </div>
              {(() => {
                const filteredSos = (sosInterests ?? []).filter((item) => {
                  const q = sosQuery.trim().toLowerCase();
                  const hay = `${item.fullName ?? ""} ${item.institution ?? ""} ${item.locationArea ?? ""} ${item.examLevel ?? ""}`.toLowerCase();
                  const matchQ = !q || hay.includes(q);
                  const matchF = sosFilter === "ALL" || String(item.status ?? "") === sosFilter;
                  return matchQ && matchF;
                });
                if (filteredSos.length === 0) {
                  return (
                    <div className="saas-card p-10 text-center text-sm text-[var(--color-text-muted)]">
                      {isBn ? "কোনো SOS আগ্রহ পাওয়া যায়নি।" : "No matching SOS volunteer interests."}
                    </div>
                  );
                }
                return (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredSos.map((item, i) => (
                      <div key={String(item.interestId ?? item.id ?? i)} className="saas-card space-y-1 p-4 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold">{String(item.fullName ?? item.name ?? (isBn ? "স্বেচ্ছাসেবক" : "Volunteer"))}</span>
                          <span className="status-badge status-warning text-[9px]">{isBn ? "সিন্থেটিক ডেমো" : "Synthetic demo"}</span>
                        </div>
                        {item.status != null && <p>{isBn ? "অবস্থা" : "Status"}: {String(item.status)}</p>}
                        {item.gradeLevel != null && <p>{isBn ? "শ্রেণি" : "Class"}: {String(item.gradeLevel)}</p>}
                        {item.institution != null && <p>{String(item.institution)}</p>}
                        {item.examLevel != null && <p>{String(item.examLevel)}{item.locationArea != null ? ` • ${String(item.locationArea)}` : ""}</p>}
                        {item.createdAt != null && <p className="text-[var(--color-text-muted)]">{new Date(String(item.createdAt)).toLocaleString(isBn ? "bn-BD" : "en-GB",{ timeZone:"Asia/Dhaka" })}</p>}
                      </div>
                    ))}
                  </div>
                );
              })()}
            </section>
          )}

          {/* VIEW: MODERN ACTIVITY LOG */}
          {view === "activity" && (
            <div className="space-y-4">
              {/* 4 KPI Summary Cards */}
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <div className="saas-card border-[var(--color-success-border)] bg-[var(--color-success-bg)] p-5">
                  <div className="flex items-center justify-between text-xs font-semibold text-[var(--color-text-secondary)]">
                    <span>Total events</span>
                    <Activity className="h-4 w-4 text-[var(--color-success)]" />
                  </div>
                  <div className="mt-2 text-3xl font-bold text-[var(--color-success)]">{logs.length}</div>
                </div>
                <div className="saas-card p-5">
                  <div className="flex items-center justify-between text-xs font-semibold text-[var(--color-text-secondary)]">
                    <span>Sign-ins</span>
                    <ShieldCheck className="h-4 w-4 text-[var(--color-brand-primary)]" />
                  </div>
                  <div className="mt-2 text-3xl font-bold text-[var(--color-brand-primary)]">{signInCount}</div>
                </div>
                <div className="saas-card p-5">
                  <div className="flex items-center justify-between text-xs font-semibold text-[var(--color-text-secondary)]">
                    <span>Changes</span>
                    <Edit3 className="h-4 w-4 text-[var(--color-brand-accent)]" />
                  </div>
                  <div className="mt-2 text-3xl font-bold">{changesCount}</div>
                </div>
                <div className="saas-card border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] p-5">
                  <div className="flex items-center justify-between text-xs font-semibold text-[var(--color-text-secondary)]">
                    <span>Deletes &amp; blocks</span>
                    <Ban className="h-4 w-4 text-[var(--color-danger)]" />
                  </div>
                  <div className="mt-2 text-3xl font-bold text-[var(--color-danger)]">{destructiveCount}</div>
                </div>
              </div>

              {/* Filter Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 md:flex-nowrap">
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2.5 sm:flex-nowrap">
                  <div className="relative min-w-0 flex-1 max-w-sm">
                    <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[var(--color-text-muted)]" />
                    <input
                      value={logQuery}
                      onChange={(e) => setLogQuery(e.target.value)}
                      placeholder="Search action, user, or details..."
                      className="input-field pl-10 text-sm"
                    />
                  </div>
                  <select
                    value={logActor}
                    onChange={(e) => setLogActor(e.target.value)}
                    aria-label="Filter by user"
                    className="input-field w-full shrink-0 text-xs sm:w-48"
                  >
                    <option value="ALL">All users</option>
                    {logActors.map((email) => (
                      <option key={email} value={email}>{email}</option>
                    ))}
                  </select>
                </div>
                <button type="button" onClick={exportLogsCsv} className="btn-secondary shrink-0 px-3.5 py-2 text-xs">
                  <Download className="h-3.5 w-3.5" /> Export CSV
                </button>
              </div>

              {/* Quick Search Tags */}
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="font-semibold text-[var(--color-text-muted)]">Tags:</span>
                {["LOGIN", "BLOCKED", "UNBLOCKED", "UPDATED", "DELETED", "DECISION"].map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setLogQuery(logQuery === tag ? "" : tag)}
                    className={`rounded-md border px-2 py-0.5 font-mono transition ${
                      logQuery === tag
                        ? "border-[var(--color-brand-primary)] bg-[var(--color-brand-primary)] text-[var(--color-brand-primary-text)]"
                        : "border-[var(--color-border)] bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)] hover:border-[var(--color-brand-primary)]"
                    }`}
                  >
                    #{tag.toLowerCase()}
                  </button>
                ))}
              </div>

              {/* Filter Chips */}
              <div className="flex flex-wrap gap-2">
                {([
                  { id: "ALL", label: "All Activity", count: logs.length },
                  { id: "ADMIN", label: "Admin Actions", count: adminActionCount },
                  { id: "AUTH", label: "Sign-ins & Security", count: signInCount },
                  { id: "REQUEST", label: "Requests & Matches", count: requestActionCount },
                  { id: "DESTRUCTIVE", label: "Deletes & Blocks", count: destructiveCount },
                ] as const).map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setLogFilter(chip.id)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      logFilter === chip.id
                        ? "bg-[var(--color-brand-primary)] text-[var(--color-brand-primary-text)]"
                        : "border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:border-[var(--color-brand-primary)]"
                    }`}
                  >
                    {chip.label} <span className="ml-1 opacity-75">{chip.count}</span>
                  </button>
                ))}
              </div>

              {/* Append-only & RBAC scope notice */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-text-muted)]">
                <div className="flex items-center gap-2">
                  <Lock className="h-3.5 w-3.5 text-[var(--color-brand-accent)]" />
                  <span>Append-only log · Click any row to open target.</span>
                </div>
                <span className={`status-badge ${isAdmin ? "status-success" : "status-warning"} text-[10px]`}>
                  {isAdmin ? "All system events" : "Your activity only"}
                </span>
              </div>

              {/* Table */}
              <div className="saas-card overflow-x-auto">
                <table className="w-full min-w-[900px] text-left text-xs">
                  <thead className="border-b border-[var(--color-border)] bg-[var(--color-bg-elevated)] text-[11px] uppercase tracking-wider text-[var(--color-text-muted)]">
                    <tr>
                      <th className="px-4 py-3">Time</th>
                      <th className="px-4 py-3">User</th>
                      <th className="px-4 py-3">Action</th>
                      <th className="px-4 py-3">Before → After</th>
                      <th className="px-4 py-3">Target / Details</th>
                      <th className="px-4 py-3 text-right">IP Address</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border)]">
                    {filteredLogs.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-10 text-center text-sm text-[var(--color-text-muted)]">
                          No activity events match the selected filters.
                        </td>
                      </tr>
                    ) : (
                      filteredLogs.map((l) => {
                        const target = logDeepLink(l, isAdmin);
                        const role = actorRoleMap.get(l.actorEmail);
                        const dt = new Date(l.createdAt);
                        const diff = extractBeforeAfter(l.details, l.action);
                        return (
                          <tr
                            key={l.id}
                            role="link"
                            tabIndex={0}
                            onClick={() => router.push(target.href)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                router.push(target.href);
                              }
                            }}
                            className="cursor-pointer transition hover:bg-[var(--color-surface-hover)]"
                          >
                            <td className="whitespace-nowrap px-4 py-3.5">
                              <div className="font-semibold text-[var(--color-text-primary)]">{dt.toLocaleDateString()}</div>
                              <div className="text-[11px] text-[var(--color-text-muted)]">
                                {dt.toLocaleTimeString()} · #{l.id.slice(0, 8)}
                              </div>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="font-semibold text-[var(--color-text-primary)]">{l.actorEmail}</div>
                              {role && (
                                <span className="mt-1 inline-block rounded-full bg-[var(--color-bg-elevated)] px-2 py-0.5 text-[10px] font-semibold text-[var(--color-text-secondary)]">
                                  {role}
                                </span>
                              )}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5">
                              <span className={`status-badge ${actionBadgeClass(l.action)} mr-1.5 text-[10px]`}>
                                {logResourceLabel(l.resourceType)}
                              </span>
                              <span className="font-semibold text-[var(--color-text-primary)]">{shortActionLabel(l.action)}</span>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5">
                              {diff ? (
                                <div className="inline-flex items-center gap-1.5 text-[11px]">
                                  <span className="rounded bg-[var(--color-bg-elevated)] px-1.5 py-0.5 font-mono text-[var(--color-text-muted)]">
                                    {diff.before}
                                  </span>
                                  <span className="text-[var(--color-text-muted)]">→</span>
                                  <span className="rounded bg-[var(--color-success-bg)] px-1.5 py-0.5 font-mono font-semibold text-[var(--color-success)]">
                                    {diff.after}
                                  </span>
                                </div>
                              ) : (
                                <span className="text-[var(--color-text-muted)]">—</span>
                              )}
                            </td>
                            <td className="max-w-[260px] px-4 py-3.5 text-[var(--color-text-secondary)]">
                              <span className="line-clamp-2">{l.details}</span>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5 text-right">
                              <span className="inline-flex rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--color-text-secondary)]">
                                {l.ipMasked || "internal"}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Decision Modal with Policy-Assisted Suggestions */}
      {decisionModal && (
        <div role="dialog" aria-modal="true" aria-labelledby="decision-modal-title" className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div ref={decisionTrap} tabIndex={-1} className="saas-card w-full max-w-md p-6">
            <h2 id="decision-modal-title" className="text-lg font-bold">{isBn ? "সিদ্ধান্ত নিশ্চিত করুন" : "Confirm"} {decisionModal.decision}</h2>
            {decisionModal.decision === "REJECTED" && (
              <div className="mt-3 space-y-1.5">
                <div className="text-[11px] font-semibold uppercase text-[var(--color-text-muted)]">Policy-Assisted Reasons</div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    "Safeguarding consent pending.",
                    "Exceeds max qualification rule.",
                    "Overlapping exam slot conflict.",
                    "Incomplete verification record.",
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setReason(preset)}
                      className="rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] px-2.5 py-1 text-[11px] hover:border-[var(--color-brand-primary)]"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} className="input-field mt-3" />
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setDecisionModal(null)} className="btn-secondary text-xs">{isBn ? "বাতিল" : "Cancel"}</button>
              <button type="button" onClick={() => void confirmDecision()} className="btn-primary text-xs">{isBn ? "জমা দিন" : "Submit"}</button>
            </div>
          </div>
        </div>
      )}

      {/* Full Edit User Modal (Email strictly immutable) */}
      {editingUser && (
        <div role="dialog" aria-modal="true" aria-labelledby="edit-user-title" className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div ref={userTrap} tabIndex={-1} className="saas-card w-full max-w-md space-y-3 p-6">
            <h2 id="edit-user-title" className="text-lg font-bold">{isBn ? "ইউজার সম্পাদনা" : "Edit User Account"}</h2>
            <label className="block text-xs font-semibold">
              Email (Super Admin editable)
              <input
                type="email"
                value={editingUser.email}
                onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })}
                className="input-field mt-1"
              />
            </label>
            <label className="block text-xs font-semibold">
              Full Name
              <input value={editingUser.fullName} onChange={(e) => setEditingUser({ ...editingUser, fullName: e.target.value })} className="input-field mt-1" />
            </label>
            <label className="block text-xs font-semibold">
              Phone Number
              <input value={editingUser.phoneMasked} onChange={(e) => setEditingUser({ ...editingUser, phoneMasked: e.target.value })} className="input-field mt-1" />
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
              <button type="button" onClick={() => setEditingUser(null)} className="btn-secondary text-xs">{isBn ? "বাতিল" : "Cancel"}</button>
              <button type="button" onClick={() => void saveUser()} className="btn-primary text-xs">{isBn ? "সংরক্ষণ" : "Save User"}</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Request Modal */}
      {editingReq && (
        <div role="dialog" aria-modal="true" aria-labelledby="edit-request-title" className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div ref={reqTrap} tabIndex={-1} className="saas-card w-full max-w-md space-y-3 p-6">
            <h2 id="edit-request-title" className="text-lg font-bold">{isBn ? "আবেদন সম্পাদনা" : "Edit Request"}</h2>
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-3 text-xs">
              <div className="font-bold">{editingReq.examName}</div>
              <div className="mt-0.5 text-[var(--color-text-muted)]">{editingReq.examLevel} • {editingReq.subject} • +{editingReq.extraTimeMinutes}m</div>
            </div>
            <label className="block text-xs font-semibold">
              Status
              <select value={editingReq.status} onChange={(e) => setEditingReq({ ...editingReq, status: e.target.value })} className="input-field mt-1">
                {!["SUBMITTED", "MATCHING", "AUTHORITY_REVIEW", "APPROVED", "REJECTED"].includes(editingReq.status) && (
                  <option value={editingReq.status}>{editingReq.status}</option>
                )}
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
              <button type="button" onClick={() => setEditingReq(null)} className="btn-secondary text-xs">{isBn ? "বাতিল" : "Cancel"}</button>
              <button type="button" onClick={() => void saveReq()} className="btn-primary text-xs">{isBn ? "সংরক্ষণ" : "Save Request"}</button>
            </div>
          </div>
        </div>
      )}
      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        isBn={isBn}
        title={
          deleteTarget?.kind === "USER"
            ? isBn ? "ইউজার মুছুন" : "Delete user account"
            : deleteTarget?.kind === "REQUEST"
              ? isBn ? "আবেদন মুছুন" : "Delete examination request"
              : isBn ? "গল্প মুছুন" : "Delete story"
        }
        itemLabel={deleteTarget?.label ?? ""}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={executeConfirmedDelete}
      />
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

function safeCsv(value:unknown) {
  const text=String(value??"");
  return /^\s*[=+@-]|^[\t\r\n]/.test(text) ? "'"+text : text;
}
