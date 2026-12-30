"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, ShieldAlert, ShieldCheck, Users } from "lucide-react";
import { useApp } from "@/shared/components/AppContext";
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
  const isBn = lang === "bn";
  const [data, setData] = useState<ScribeDashboardDto | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await apiRequest<ScribeDashboardDto>("/api/v1/scribe/assignments");
      setData(res);
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Failed to load assignments");
    }
  }, []);

  useEffect(() => {
    if (user) void load();
  }, [user, load]);

  const act = async (path: string, body?: object, msg?: string) => {
    setError(null);
    setMessage(null);
    try {
      await apiRequest(path, { method: "POST", body: body ? JSON.stringify(body) : undefined });
      setMessage(msg ?? "Updated successfully.");
      await load();
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Action failed");
    }
  };

  if (authLoading) return <div className="py-12 text-center text-sm">Loading...</div>;
  if (!user) {
    return (
      <div className="glass-card mx-auto max-w-lg p-8 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-amber-300" />
        <h1 className="mt-4 text-2xl font-bold">{isBn ? "লগইন প্রয়োজন" : "Sign in Required"}</h1>
        <Link href="/login" className="btn-primary mt-5">{isBn ? "ডেমো লগইন" : "Go to Login"}</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-semibold uppercase tracking-wider text-teal-300">
          {isBn ? "শ্রুতিলিপিকার পোর্টাল • DEMO DATA" : "Scribe Portal • DEMO DATA"}
        </span>
        <h1 className="text-3xl font-bold">{isBn ? "আমার প্রোফাইল ও অ্যাসাইনমেন্ট" : "My Profile & Exam Assignments"}</h1>
      </div>

      {message && <div role="status" className="rounded-xl border border-emerald-400/40 bg-emerald-500/10 p-3 text-sm text-emerald-200">{message}</div>}
      {error && <div role="alert" className="rounded-xl border border-red-400/40 bg-red-500/10 p-3 text-sm text-red-200">{error}</div>}

      {data?.profile && (
        <section className="glass-card grid gap-4 p-6 sm:grid-cols-4">
          <div>
            <div className="text-xs text-[var(--color-text-muted)]">Qualification</div>
            <div className="text-lg font-bold text-teal-300">Class {data.profile.gradeLevel}</div>
          </div>
          <div>
            <div className="text-xs text-[var(--color-text-muted)]">Institution</div>
            <div className="text-sm font-semibold">{data.profile.institution}</div>
          </div>
          <div>
            <div className="text-xs text-[var(--color-text-muted)]">Service Area</div>
            <div className="text-sm font-semibold">{data.profile.serviceArea}</div>
          </div>
          <div>
            <div className="text-xs text-[var(--color-text-muted)]">Verification &amp; Score</div>
            <div className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-300">
              <ShieldCheck className="h-4 w-4" />
              {data.profile.verificationStatus} ({data.profile.reliabilityScore}%)
            </div>
          </div>
        </section>
      )}

      <section className="space-y-4">
        <h2 className="flex items-center gap-2 text-xl font-bold">
          <Users className="h-5 w-5 text-cyan-300" />
          <span>{isBn ? "নির্ধারিত পরীক্ষার আমন্ত্রণ" : "Assigned Examination Invitations"}</span>
        </h2>

        <div className="grid gap-4 md:grid-cols-2">
          {(data?.assignments ?? []).map((a) => (
            <div key={a.matchId} className="glass-card p-6">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-teal-500/20 px-2.5 py-0.5 text-xs font-bold text-teal-300">{a.slotType}</span>
                <span className="rounded-full bg-amber-400/15 px-2.5 py-0.5 text-xs font-bold text-amber-300">{a.status}</span>
              </div>
              <h3 className="mt-2 text-lg font-bold">{a.examName}</h3>
              <p className="text-sm text-[var(--color-text-secondary)]">
                {a.subject} • {a.centreName}
              </p>
              <div className="mt-2 text-xs text-[var(--color-text-muted)]">
                Duration: {a.durationMinutes}m + {a.extraTimeMinutes}m extra • Chaperone: {a.chaperoneName}
              </div>
              <div className="mt-2 flex flex-wrap gap-2 text-xs">
                <span className={`rounded px-2 py-0.5 ${a.safeguardingCleared ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-300"}`}>
                  {a.safeguardingCleared ? "Guardian Consent Cleared" : "Guardian Consent Pending"}
                </span>
                <span className="rounded bg-white/10 px-2 py-0.5">Authority: {a.authorityDecision}</span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {a.status === "NOMINATED" && (
                  <button type="button" onClick={() => void act(`/api/v1/matches/${a.matchId}/accept`, undefined, "Assignment accepted.")} className="btn-primary px-4 py-1.5 text-xs">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Accept
                  </button>
                )}
                {a.status !== "WITHDRAWN" && a.status !== "REJECTED" && (
                  <button type="button" onClick={() => void act(`/api/v1/matches/${a.matchId}/withdraw`, { reason: "Unavailable (scribe portal)" }, "Withdrawn & backup promotion checked.")} className="rounded-full border border-red-400/40 px-4 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-500/10">
                    Withdraw
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
