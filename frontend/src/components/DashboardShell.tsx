"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import React, { Suspense, useState } from "react";
import {
  Activity,
  BookOpen,
  ClipboardCheck,
  Compass,
  Contrast,
  Edit3,
  FileText,
  Home,
  LayoutDashboard,
  LogOut,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  Sun,
  UserCircle2,
  Users,
} from "lucide-react";
import { useApp } from "@/shared/components/AppContext";
import { ListenButton } from "@/components/ListenButton";

interface DashboardShellProps {
  title: string;
  subtitle?: string;
  readAloudText?: string;
  children: React.ReactNode;
}

function DashboardShellInner({ title, subtitle, readAloudText, children }: DashboardShellProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, lang, setLang, theme, setTheme, fontScale, setFontScale, logout } = useApp();
  const [collapsed, setCollapsed] = useState(false);
  const isBn = lang === "bn";
  const currentView = searchParams?.get("view") ?? "review";
  const isAdmin = user?.role === "ADMIN";
  const isStaff = user?.role === "AUTHORITY" || user?.role === "ADMIN";

  const cycleTheme = () => {
    if (theme === "dark") setTheme("high-contrast");
    else if (theme === "high-contrast") setTheme("light");
    else setTheme("dark");
  };

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  const linkClass = (active: boolean) =>
    `flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition ${
      active
        ? "bg-[var(--color-brand-primary)] text-[var(--color-brand-primary-text)] shadow-sm"
        : "text-[var(--color-sidebar-text)] hover:bg-[var(--color-sidebar-surface)] hover:text-white"
    }`;

  const initial = (user?.fullName?.[0] ?? user?.email?.[0] ?? "U").toUpperCase();

  return (
    <div className="flex min-h-[calc(100vh-1rem)] gap-4 pb-20 lg:pb-6">
      {/* Structured SaaS Sidebar (MealMate / Osen inspired) */}
      <aside
        aria-label={isBn ? "ড্যাশবোর্ড সাইডবার" : "Dashboard sidebar"}
        className={`sticky top-3 hidden h-[calc(100vh-1.5rem)] shrink-0 flex-col rounded-2xl border border-[var(--color-sidebar-border)] bg-[var(--color-sidebar-bg)] text-[var(--color-sidebar-text)] shadow-lg transition-all duration-200 lg:flex no-print ${
          collapsed ? "w-[72px]" : "w-56"
        }`}
      >
        <div className="flex items-center justify-between border-b border-[var(--color-sidebar-border)] px-3.5 py-4">
          <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0e5c45] text-[#f5b82e]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            {!collapsed && (
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-white">{isBn ? "শ্রুতিসাথী" : "ShrutiSathi"}</div>
                <div className="truncate text-[10px] font-medium text-[#86d8a6]">SDG 10 • Target 10.2</div>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        </div>

        <nav className="mt-3 flex-1 space-y-1 overflow-y-auto px-2.5">
          {!collapsed && (
            <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              {isBn ? "ওয়ার্কস্পেস" : "Workspace"}
            </div>
          )}
          <Link href="/examinee" className={linkClass(pathname === "/examinee")}>
            <LayoutDashboard className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{isBn ? "পরীক্ষার্থী" : "Examinee"}</span>}
          </Link>
          <Link href="/scribe" className={linkClass(pathname === "/scribe")}>
            <Users className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{isBn ? "শ্রুতিলিপিকার" : "Scribe"}</span>}
          </Link>

          {isStaff && (
            <>
              {!collapsed && (
                <div className="px-2 pb-1 pt-4 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  {isBn ? "অ্যাডমিন ও লগ" : "Admin & Logs"}
                </div>
              )}
              <Link href="/authority?view=review" className={linkClass(pathname === "/authority" && currentView === "review")}>
                <ClipboardCheck className="h-4 w-4 shrink-0" />
                {!collapsed && <span>{isBn ? "রিভিউ কিউ" : "Review Queue"}</span>}
              </Link>
              {isAdmin && (
                <>
                  <Link href="/authority?view=requests" className={linkClass(pathname === "/authority" && currentView === "requests")}>
                    <Edit3 className="h-4 w-4 shrink-0" />
                    {!collapsed && <span>{isBn ? "আবেদন ম্যানেজ" : "Manage Requests"}</span>}
                  </Link>
                  <Link href="/authority?view=users" className={linkClass(pathname === "/authority" && currentView === "users")}>
                    <Users className="h-4 w-4 shrink-0" />
                    {!collapsed && <span>{isBn ? "ইউজার ম্যানেজ" : "Users"}</span>}
                  </Link>
                </>
              )}
              <Link href="/authority?view=activity" className={linkClass(pathname === "/authority" && currentView === "activity")}>
                <Activity className="h-4 w-4 shrink-0" />
                {!collapsed && <span>{isBn ? "অ্যাক্টিভিটি লগ" : "Activity Log"}</span>}
              </Link>
            </>
          )}

          {!collapsed && (
            <div className="px-2 pb-1 pt-4 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              {isBn ? "অ্যাকাউন্ট ও গাইড" : "Account & Docs"}
            </div>
          )}
          <Link href="/profile" className={linkClass(pathname === "/profile")}>
            <UserCircle2 className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{isBn ? "প্রোফাইল" : "Profile"}</span>}
          </Link>
          <Link href="/roadmap" className={linkClass(pathname === "/roadmap")}>
            <Compass className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{isBn ? "রোডম্যাপ" : "Roadmap"}</span>}
          </Link>
          <Link href="/docs" className={linkClass(pathname === "/docs")}>
            <BookOpen className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{isBn ? "ডক্স" : "Docs"}</span>}
          </Link>
        </nav>

        <div className="border-t border-[var(--color-sidebar-border)] p-3">
          <Link href="/" className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white">
            <Home className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{isBn ? "হোম" : "Home"}</span>}
          </Link>
          {user && (
            <button type="button" onClick={() => void handleLogout()} className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-rose-400 hover:bg-rose-500/10">
              <LogOut className="h-4 w-4 shrink-0" />
              {!collapsed && <span>{isBn ? "লগআউট" : "Sign Out"}</span>}
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="min-w-0 flex-1 space-y-5">
        {/* Sticky Top Bar with Profile Avatar */}
        <div className="sticky top-2 z-30 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/95 px-4 py-3 shadow-sm backdrop-blur-md no-print">
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold text-[var(--color-text-primary)] sm:text-xl">{title}</h1>
            {subtitle && <p className="truncate text-xs text-[var(--color-text-muted)]">{subtitle}</p>}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {readAloudText && <ListenButton text={readAloudText} />}
            <button type="button" onClick={() => setLang(lang === "bn" ? "en" : "bn")} className="rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] px-3 py-1 text-xs font-semibold hover:border-[var(--color-brand-primary)]">
              {lang === "bn" ? "EN" : "বাংলা"}
            </button>
            <button type="button" onClick={() => setFontScale(fontScale <= 0.9 ? 1.0 : fontScale - 0.1)} className="rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] px-2.5 py-1 text-xs font-bold" aria-label="Decrease text size">
              A-
            </button>
            <button type="button" onClick={() => setFontScale(fontScale >= 1.3 ? 1.0 : fontScale + 0.1)} className="rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] px-2.5 py-1 text-xs font-bold" aria-label="Increase text size">
              A+
            </button>
            <button type="button" onClick={cycleTheme} className="inline-flex items-center gap-1 rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] px-2.5 py-1 text-xs font-semibold" aria-label={`Switch theme (current ${theme})`}>
              {theme === "light" && <Sun className="h-3.5 w-3.5 text-amber-600" />}
              {theme === "dark" && <Moon className="h-3.5 w-3.5 text-[#86d8a6]" />}
              {theme === "high-contrast" && <Contrast className="h-3.5 w-3.5 text-yellow-300" />}
            </button>

            {user && (
              <Link
                href="/profile"
                title={`${user.fullName} (${user.role})`}
                aria-label="Open my profile"
                className="ml-1 inline-flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-[var(--color-brand-primary)] bg-[var(--color-brand-primary)] text-xs font-bold text-[var(--color-brand-primary-text)] transition hover:opacity-90"
              >
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  initial
                )}
              </Link>
            )}
          </div>
        </div>

        {children}
      </div>

      {/* Mobile Bottom Nav */}
      <nav aria-label="Mobile navigation" className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-[var(--color-border)] bg-[var(--color-surface)]/95 px-2 py-2 shadow-lg backdrop-blur-md lg:hidden no-print">
        <Link href="/examinee" className={`flex flex-col items-center gap-0.5 text-[10px] font-semibold ${pathname === "/examinee" ? "text-[var(--color-brand-primary)]" : "text-[var(--color-text-muted)]"}`}>
          <LayoutDashboard className="h-5 w-5" /><span>{isBn ? "পরীক্ষার্থী" : "Examinee"}</span>
        </Link>
        <Link href="/scribe" className={`flex flex-col items-center gap-0.5 text-[10px] font-semibold ${pathname === "/scribe" ? "text-[var(--color-brand-primary)]" : "text-[var(--color-text-muted)]"}`}>
          <Users className="h-5 w-5" /><span>{isBn ? "স্রাইব" : "Scribe"}</span>
        </Link>
        <Link href="/authority" className={`flex flex-col items-center gap-0.5 text-[10px] font-semibold ${pathname === "/authority" ? "text-[var(--color-brand-primary)]" : "text-[var(--color-text-muted)]"}`}>
          <ClipboardCheck className="h-5 w-5" /><span>{isBn ? "অ্যাডমিন" : "Admin"}</span>
        </Link>
        <Link href="/profile" className={`flex flex-col items-center gap-0.5 text-[10px] font-semibold ${pathname === "/profile" ? "text-[var(--color-brand-primary)]" : "text-[var(--color-text-muted)]"}`}>
          <UserCircle2 className="h-5 w-5" /><span>{isBn ? "প্রোফাইল" : "Profile"}</span>
        </Link>
        <Link href="/docs" className={`flex flex-col items-center gap-0.5 text-[10px] font-semibold ${pathname === "/docs" ? "text-[var(--color-brand-primary)]" : "text-[var(--color-text-muted)]"}`}>
          <FileText className="h-5 w-5" /><span>Docs</span>
        </Link>
      </nav>
    </div>
  );
}

export function DashboardShell(props: DashboardShellProps) {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm">Loading workspace…</div>}>
      <DashboardShellInner {...props} />
    </Suspense>
  );
}
