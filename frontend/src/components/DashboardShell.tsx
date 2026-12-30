"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import React, { Suspense, useEffect, useRef, useState } from "react";
import {
  Activity,
  BarChart3,
  Bell,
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
  Settings,
  ShieldCheck,
  Sun,
  Type,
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
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [fontOpen, setFontOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const fontRef = useRef<HTMLDivElement>(null);

  const isBn = lang === "bn";
  const currentView = searchParams?.get("view") ?? "overview";
  const isAdmin = user?.role === "ADMIN";
  const isStaff = user?.role === "AUTHORITY" || user?.role === "ADMIN";

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setProfileOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (fontRef.current && !fontRef.current.contains(e.target as Node)) setFontOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setProfileOpen(false);
        setNotifOpen(false);
        setFontOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, []);

  const cycleTheme = () => {
    if (theme === "dark") setTheme("high-contrast");
    else if (theme === "high-contrast") setTheme("light");
    else setTheme("dark");
  };

  const handleLogout = async () => {
    setProfileOpen(false);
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
    <div className="flex min-h-[calc(100vh-1rem)] items-start gap-5 pb-20 lg:pb-6">
      {/* Structured Executive Sidebar (no inner scrollbar) */}
      <aside
        aria-label={isBn ? "ড্যাশবোর্ড সাইডবার" : "Dashboard sidebar"}
        className={`hidden min-h-[calc(100vh-2rem)] shrink-0 flex-col rounded-2xl border border-[var(--color-sidebar-border)] bg-[var(--color-sidebar-bg)] text-[var(--color-sidebar-text)] shadow-lg transition-all duration-200 lg:flex no-print ${
          collapsed ? "w-[72px]" : "w-56"
        }`}
      >
        <div className="flex items-center justify-between border-b border-[var(--color-sidebar-border)] px-3.5 py-3.5">
          <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0e5c45] text-[#f5b82e]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            </span>
            {!collapsed && (
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-white">{isBn ? "শ্রুতিসাথী" : "ShrutiSathi"}</div>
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

        <nav className="mt-2 flex-1 space-y-0.5 px-2.5">
          {isStaff && (
            <>
              {!collapsed && (
                <div className="px-2 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  {isBn ? "ওভারভিউ" : "Overview"}
                </div>
              )}
              <Link href="/authority?view=overview" className={linkClass(pathname === "/authority" && currentView === "overview")}>
                <LayoutDashboard className="h-4 w-4 shrink-0" />
                {!collapsed && <span>{isBn ? "ওভারভিউ" : "Overview"}</span>}
              </Link>
              <Link href="/authority?view=analytics" className={linkClass(pathname === "/authority" && currentView === "analytics")}>
                <BarChart3 className="h-4 w-4 shrink-0" />
                {!collapsed && <span>{isBn ? "রিপোর্ট" : "Reports"}</span>}
              </Link>
            </>
          )}

          {!collapsed && (
            <div className={`px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500 ${isStaff ? "pt-3" : "pt-2"}`}>
              {isBn ? "ওয়ার্কস্পেস" : "Workspace"}
            </div>
          )}
          <Link href="/examinee" className={linkClass(pathname === "/examinee")}>
            <FileText className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{isBn ? "পরীক্ষার্থী" : "Examinee"}</span>}
          </Link>
          <Link href="/scribe" className={linkClass(pathname === "/scribe")}>
            <Users className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{isBn ? "শ্রুতিলিপিকার" : "Scribe"}</span>}
          </Link>

          {isStaff && (
            <>
              {!collapsed && (
                <div className="px-2 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  {isBn ? "অ্যাডমিন" : "Admin"}
                </div>
              )}
              <Link href="/authority?view=review" className={linkClass(pathname === "/authority" && currentView === "review")}>
                <ClipboardCheck className="h-4 w-4 shrink-0" />
                {!collapsed && <span>{isBn ? "রিভিউ" : "Reviews"}</span>}
              </Link>
              {isAdmin && (
                <>
                  <Link href="/authority?view=requests" className={linkClass(pathname === "/authority" && currentView === "requests")}>
                    <Edit3 className="h-4 w-4 shrink-0" />
                    {!collapsed && <span>{isBn ? "রিকোয়েস্ট" : "Requests"}</span>}
                  </Link>
                  <Link href="/authority?view=users" className={linkClass(pathname === "/authority" && currentView === "users")}>
                    <Users className="h-4 w-4 shrink-0" />
                    {!collapsed && <span>{isBn ? "ইউজার" : "Users"}</span>}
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
            <div className="px-2 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              {isBn ? "সিস্টেম" : "System"}
            </div>
          )}
          <Link href="/settings" className={linkClass(pathname === "/settings")}>
            <Settings className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{isBn ? "সেটিংস" : "Settings"}</span>}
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

        <div className="mt-4 border-t border-[var(--color-sidebar-border)] p-3">
          <Link href="/" className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white">
            <Home className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{isBn ? "হোম পেজ" : "Public Site"}</span>}
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="min-w-0 flex-1 space-y-5">
        {/* Clean Non-overlapping Top Bar */}
        <header className="relative z-30 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] px-5 py-3.5 shadow-sm no-print">
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold text-[var(--color-text-primary)] sm:text-xl">{title}</h1>
            {subtitle && <p className="truncate text-xs text-[var(--color-text-muted)]">{subtitle}</p>}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {readAloudText && <ListenButton text={readAloudText} />}
            <button type="button" onClick={() => setLang(lang === "bn" ? "en" : "bn")} className="rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] px-3 py-1 text-xs font-semibold hover:border-[var(--color-brand-primary)]">
              {lang === "bn" ? "EN" : "বাংলা"}
            </button>

            {/* Sleek TT Text Size Popover */}
            <div className="relative" ref={fontRef}>
              <button
                type="button"
                onClick={() => { setFontOpen(!fontOpen); setNotifOpen(false); setProfileOpen(false); }}
                aria-expanded={fontOpen}
                aria-label="Text size settings"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] hover:border-[var(--color-brand-primary)]"
              >
                <Type className="h-3.5 w-3.5" />
              </button>
              {fontOpen && (
                <div className="absolute right-0 top-10 z-50 w-52 rounded-2xl border border-[var(--color-border-strong)] bg-[var(--color-surface)] p-3 shadow-[var(--shadow-elevated)]">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>{isBn ? "লেখার আকার" : "Text size"}</span>
                    <span className="font-mono text-[11px] text-[var(--color-brand-primary)]">{Math.round(fontScale * 100)}%</span>
                  </div>
                  <div className="mt-2.5 flex items-center gap-1.5">
                    <button type="button" onClick={() => setFontScale(Math.max(0.9, Number((fontScale - 0.1).toFixed(1))))} className="btn-secondary flex-1 py-1 text-xs font-bold">A-</button>
                    <button type="button" onClick={() => setFontScale(1.0)} className="btn-secondary flex-1 py-1 text-[11px]">Reset</button>
                    <button type="button" onClick={() => setFontScale(Math.min(1.3, Number((fontScale + 0.1).toFixed(1))))} className="btn-secondary flex-1 py-1 text-xs font-bold">A+</button>
                  </div>
                </div>
              )}
            </div>

            <button type="button" onClick={cycleTheme} className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] hover:border-[var(--color-brand-primary)]" aria-label={`Switch theme (current ${theme})`}>
              {theme === "light" && <Sun className="h-3.5 w-3.5 text-amber-600" />}
              {theme === "dark" && <Moon className="h-3.5 w-3.5 text-[#86d8a6]" />}
              {theme === "high-contrast" && <Contrast className="h-3.5 w-3.5 text-yellow-300" />}
            </button>

            {/* Notifications Bell Popover */}
            {user && (
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => { setNotifOpen(!notifOpen); setProfileOpen(false); }}
                  aria-label="Notifications"
                  className="relative inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] hover:border-[var(--color-brand-primary)]"
                >
                  <Bell className="h-3.5 w-3.5" />
                  <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[var(--color-brand-accent)]" />
                </button>
                {notifOpen && (
                  <div className="absolute right-0 top-10 z-50 w-72 rounded-2xl border border-[var(--color-border-strong)] bg-[var(--color-surface)] p-3 shadow-[var(--shadow-elevated)]">
                    <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-2 text-xs font-bold">
                      <span>{isBn ? "নোটিফিকেশন" : "Notifications"}</span>
                      <span className="status-badge status-success text-[10px]">Live</span>
                    </div>
                    <ul className="mt-2 space-y-2 text-xs">
                      <li className="rounded-xl bg-[var(--color-bg-elevated)] p-2.5">
                        <div className="font-semibold text-[var(--color-text-primary)]">Policy 2025 Active</div>
                        <div className="mt-0.5 text-[var(--color-text-muted)]">SSC max Class 8 &amp; extra time 15m/hr enabled.</div>
                      </li>
                      <li className="rounded-xl bg-[var(--color-bg-elevated)] p-2.5">
                        <div className="font-semibold text-[var(--color-text-primary)]">Security Audit Active</div>
                        <div className="mt-0.5 text-[var(--color-text-muted)]">RBAC-scoped activity logging with IP detection.</div>
                      </li>
                    </ul>
                    {isStaff && (
                      <Link
                        href="/authority?view=activity"
                        onClick={() => setNotifOpen(false)}
                        className="mt-2.5 block rounded-xl bg-[var(--color-brand-primary)] py-1.5 text-center text-xs font-semibold text-[var(--color-brand-primary-text)]"
                      >
                        {isBn ? "অ্যাক্টিভিটি লগ দেখুন" : "Open Activity Log"}
                      </Link>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Profile Avatar Popover (My Profile / Settings / Sign Out) */}
            {user && (
              <div className="relative ml-1" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setProfileOpen(!profileOpen)}
                  aria-expanded={profileOpen}
                  aria-haspopup="menu"
                  aria-label="Open account menu"
                  className="inline-flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border-2 border-[var(--color-brand-primary)] bg-[var(--color-brand-primary)] text-xs font-bold text-[var(--color-brand-primary-text)] transition hover:opacity-90"
                >
                  {user.avatarUrl ? <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" /> : initial}
                </button>

                {profileOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 top-11 z-50 w-64 rounded-2xl border border-[var(--color-border-strong)] bg-[var(--color-surface)] p-3 shadow-[var(--shadow-elevated)]"
                  >
                    <div className="flex items-center gap-3 border-b border-[var(--color-border)] pb-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--color-brand-primary)] text-sm font-bold text-[var(--color-brand-primary-text)]">
                        {user.avatarUrl ? <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" /> : initial}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold">{user.fullName}</div>
                        <div className="truncate text-[11px] text-[var(--color-text-muted)]">{user.email}</div>
                        <span className="status-badge status-success mt-1 text-[10px]">{user.role}</span>
                      </div>
                    </div>
                    <div className="mt-2 space-y-1 text-sm">
                      <Link href="/profile" role="menuitem" onClick={() => setProfileOpen(false)} className="flex items-center gap-2.5 rounded-xl px-3 py-2 hover:bg-[var(--color-surface-hover)]">
                        <UserCircle2 className="h-4 w-4 text-[var(--color-brand-primary)]" />
                        <span>{isBn ? "আমার প্রোফাইল" : "My Profile"}</span>
                      </Link>
                      <Link href="/settings" role="menuitem" onClick={() => setProfileOpen(false)} className="flex items-center gap-2.5 rounded-xl px-3 py-2 hover:bg-[var(--color-surface-hover)]">
                        <Settings className="h-4 w-4 text-[var(--color-brand-primary)]" />
                        <span>{isBn ? "সেটিংস" : "Settings"}</span>
                      </Link>
                      <button type="button" role="menuitem" onClick={() => void handleLogout()} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[var(--color-danger)] hover:bg-[var(--color-danger-bg)]">
                        <LogOut className="h-4 w-4" />
                        <span>{isBn ? "সাইন আউট" : "Sign out"}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        {children}
      </div>

      {/* Mobile Bottom Nav */}
      <nav aria-label="Mobile navigation" className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-[var(--color-border)] bg-[var(--color-surface)]/95 px-2 py-2 shadow-lg backdrop-blur-md lg:hidden no-print">
        <Link href="/examinee" className={`flex flex-col items-center gap-0.5 text-[10px] font-semibold ${pathname === "/examinee" ? "text-[var(--color-brand-primary)]" : "text-[var(--color-text-muted)]"}`}>
          <FileText className="h-5 w-5" /><span>{isBn ? "পরীক্ষার্থী" : "Examinee"}</span>
        </Link>
        <Link href="/scribe" className={`flex flex-col items-center gap-0.5 text-[10px] font-semibold ${pathname === "/scribe" ? "text-[var(--color-brand-primary)]" : "text-[var(--color-text-muted)]"}`}>
          <Users className="h-5 w-5" /><span>{isBn ? "স্রাইব" : "Scribe"}</span>
        </Link>
        <Link href="/authority" className={`flex flex-col items-center gap-0.5 text-[10px] font-semibold ${pathname === "/authority" ? "text-[var(--color-brand-primary)]" : "text-[var(--color-text-muted)]"}`}>
          <LayoutDashboard className="h-5 w-5" /><span>{isBn ? "অ্যাডমিন" : "Admin"}</span>
        </Link>
        <Link href="/settings" className={`flex flex-col items-center gap-0.5 text-[10px] font-semibold ${pathname === "/settings" ? "text-[var(--color-brand-primary)]" : "text-[var(--color-text-muted)]"}`}>
          <Settings className="h-5 w-5" /><span>{isBn ? "সেটিংস" : "Settings"}</span>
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
