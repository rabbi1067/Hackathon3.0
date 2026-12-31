"use client";

import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { useApp } from "@/shared/components/AppContext";
import { DashboardShell } from "@/components/DashboardShell";
import { DashboardSkeleton } from "@/components/Skeleton";
import { Support } from "@/components/Support";

export default function SupportPage() {
  const { lang, user, authLoading } = useApp();
  const isBn = lang === "bn";
  const title = isBn ? "সহায়তা ও অভিযোগ" : "Support & Reports";

  if (authLoading) {
    return (
      <DashboardShell title={title}>
        <DashboardSkeleton />
      </DashboardShell>
    );
  }

  if (!user) {
    return (
      <DashboardShell title={title}>
        <div className="saas-card mx-auto max-w-md p-10 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-[var(--color-warning)]" aria-hidden="true" />
          <h2 className="mt-4 text-xl font-bold">{isBn ? "লগইন প্রয়োজন" : "Sign in required"}</h2>
          <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
            {isBn
              ? "মতামত বা অভিযোগ পাঠাতে আগে লগইন করুন।"
              : "Sign in first to send feedback or a report."}
          </p>
          <Link href="/login" className="btn-primary mt-6">
            {isBn ? "লগইন করুন" : "Sign in"}
          </Link>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell
      title={title}
      subtitle={
        user.role === "SCRIBE"
          ? isBn ? "সময়সূচি, মতামত ও অভিযোগ" : "Availability, feedback and reports"
          : user.role === "ADMIN" || user.role === "SUPER_ADMIN"
            ? isBn ? "শ্রুতিলিপিকার তালিকা, মতামত ও অভিযোগ নিষ্পত্তি" : "Scribe roster, feedback and report resolution"
            : isBn ? "মতামত ও অভিযোগ পাঠান" : "Send feedback or a report"
      }
    >
      <Support />
    </DashboardShell>
  );
}
