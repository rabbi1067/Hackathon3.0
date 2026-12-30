"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import React, { useState } from "react";
import {
  BookOpen,
  ClipboardCheck,
  Compass,
  Contrast,
  FileText,
  Home,
  LayoutDashboard,
  LogOut,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  Sun,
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

/**
 * Modern SaaS Dashboard Shell (Linear / NoteLagbe / MealMate inspired)
 * Desktop: Collapsible dark navy sidebar + sticky top bar with global a11y controls
 * Mobile: Responsive app-like bottom navigation bar
 */
export function DashboardShell({ title, subtitle, readAloudText, children }: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, lang, setLang, theme, setTheme, fontScale, setFontScale, logout } = useApp();
  const [collapsed, setCollapsed] = useState(false);
  const isBn = lang === "bn";

  const cycleTheme = () => {
    if (theme === "light") setTheme("dark");
    else if (theme === "dark") setTheme("high-contrast");
    else setTheme("light");
  };

  const navItems = [
    { href: "/examinee", labelBn: "পরীক্ষার্থী", labelEn: "Examinee", icon: LayoutDashboard, group: "workspace" },
    { href: "/scribe", labelBn: "শ্রুতিলিপিকার", labelEn: "Scribe", icon: Users, group: "workspace" },
    { href: "/authority", labelBn: "কর্তৃপক্ষ", labelEn: "Authority", icon: ClipboardCheck, group: "workspace" },
    { href: "/roadmap", labelBn: "রোডম্যাপ", labelEn: "Roadmap", icon: Compass, group: "resources" },
    { href: "/docs", labelBn: "ডকুমেন্টেশন", labelEn: "Docs", icon: BookOpen, group: "resources" },
  ];

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  return (
    <div className="flex min-h-[calc(100vh-1rem)] gap-4 pb-20 lg:pb-6">
      {/* Desktop Collapsible Sidebar (Deep Navy #0F172A) */}
      <aside
        aria-label={isBn ? "ড্যাশবোর্ড সাইডবার" : "Dashboard sidebar"}
        className={`sticky top-3 hidden h-[calc(100vh-1.5rem)] shrink-0 flex-col rounded-2xl border border-[var(--color-sidebar-border)] bg-[var(--color-sidebar-bg)] text-[var(--color-sidebar-text)] shadow-lg transition-all duration-200 lg:flex no-print ${
          collapsed ? "w-[72px]" : "w-56"
        }`}
      >
        {/* Brand */}
        <div className="flex items-center justify-between border-b border-[var(--color-sidebar-border)] px-3.5 py-4">
          <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            {!collapsed && (
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-white">
                  {isBn ? "শ্রুতিসাথী" : "ShrutiSathi"}
                </div>
                <div className="truncate text-[10px] font-medium text-teal-400">
                  SDG 10 • Target 10.2
                </div>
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

        {/* Live Status Pill */}
        {!collapsed && (
          <div className="px-3.5 pt-3">
            <div className="flex items-center justify-between rounded-lg bg-white/5 px-2.5 py-1.5 text-[11px]">
              <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                {isBn ? "সক্রিয় ডেমো" : "Live Demo"}
              </span>
              <span className="rounded bg-teal-500/20 px-1.5 py-0.5 text-[10px] font-bold text-teal-300">
                {user?.role ?? "GUEST"}
              </span>
            </div>
          </div>
        )}

        {/* Nav links */}
        <nav className="mt-4 flex-1 space-y-1 px-2.5">
          {!collapsed && (
            <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              {isBn ? "ওয়ার্কস্পেস" : "Workspace"}
            </div>
          )}
          {navItems
            .filter((i) => i.group === "workspace")
            .map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(item.href + "/");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={isBn ? item.labelBn : item.labelEn}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                    active
                      ? "bg-[var(--color-brand-primary)] text-[var(--color-brand-primary-text)] shadow-sm"
                      : "text-[var(--color-sidebar-text)] hover:bg-[var(--color-sidebar-surface)] hover:text-white"
                  }`}
                >
                  <Icon className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
                  {!collapsed && <span>{isBn ? item.labelBn : item.labelEn}</span>}
                </Link>
              );
            })}

          {!collapsed && (
            <div className="px-2 pb-1 pt-5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              {isBn ? "স্বচ্ছতা ও গাইড" : "Resources"}
            </div>
          )}
          {navItems
            .filter((i) => i.group === "resources")
            .map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={isBn ? item.labelBn : item.labelEn}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                    active
                      ? "bg-[var(--color-brand-primary)] text-[var(--color-brand-primary-text)] shadow-sm"
                      : "text-[var(--color-sidebar-text)] hover:bg-[var(--color-sidebar-surface)] hover:text-white"
                  }`}
                >
                  <Icon className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
                  {!collapsed && <span>{isBn ? item.labelBn : item.labelEn}</span>}
                </Link>
              );
            })}
        </nav>

        {/* Bottom user/logout */}
        <div className="border-t border-[var(--color-sidebar-border)] p-3">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <Home className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{isBn ? "হোমপেজে ফিরুন" : "Back to Home"}</span>}
          </Link>
          {user && (
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-rose-400 hover:bg-rose-500/10"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              {!collapsed && <span>{isBn ? "লগআউট" : "Sign Out"}</span>}
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="min-w-0 flex-1 space-y-5">
        {/* Sticky Top Bar */}
        <div className="sticky top-2 z-30 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/95 px-4 py-3 shadow-sm backdrop-blur-md no-print">
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold text-[var(--color-text-primary)] sm:text-xl">
              {title}
            </h1>
            {subtitle && (
              <p className="truncate text-xs text-[var(--color-text-muted)]">{subtitle}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {readAloudText && <ListenButton text={readAloudText} />}
            <button
              type="button"
              onClick={() => setLang(lang === "bn" ? "en" : "bn")}
              className="rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] px-3 py-1 text-xs font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-brand-primary)]"
              aria-label="Toggle language"
            >
              {lang === "bn" ? "EN" : "বাংলা"}
            </button>
            <button
              type="button"
              onClick={() => setFontScale(fontScale <= 0.9 ? 1.0 : fontScale - 0.1)}
              className="rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] px-2.5 py-1 text-xs font-bold"
              aria-label="Decrease text size"
            >
              A-
            </button>
            <button
              type="button"
              onClick={() => setFontScale(fontScale >= 1.3 ? 1.0 : fontScale + 0.1)}
              className="rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] px-2.5 py-1 text-xs font-bold"
              aria-label="Increase text size"
            >
              A+
            </button>
            <button
              type="button"
              onClick={cycleTheme}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] px-2.5 py-1 text-xs font-semibold"
              aria-label={`Switch theme (current ${theme})`}
              title={`Theme: ${theme}`}
            >
              {theme === "light" && <Sun className="h-3.5 w-3.5 text-amber-600" />}
              {theme === "dark" && <Moon className="h-3.5 w-3.5 text-teal-400" />}
              {theme === "high-contrast" && <Contrast className="h-3.5 w-3.5 text-yellow-300" />}
            </button>
            {user && (
              <span className="hidden rounded-full bg-[var(--color-brand-primary)] px-2.5 py-1 text-[11px] font-bold text-white sm:inline-flex">
                {user.role}
              </span>
            )}
          </div>
        </div>

        {/* Page Body */}
        {children}
      </div>

      {/* Mobile Bottom Navigation Bar (320px+) */}
      <nav
        aria-label={isBn ? "মোবাইল নেভিগেশন" : "Mobile navigation"}
        className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-[var(--color-border)] bg-[var(--color-surface)]/95 px-2 py-2 shadow-lg backdrop-blur-md lg:hidden no-print"
      >
        <Link href="/" className={`flex flex-col items-center gap-0.5 text-[10px] font-semibold ${pathname === "/" ? "text-[var(--color-brand-primary)]" : "text-[var(--color-text-muted)]"}`}>
          <Home className="h-5 w-5" />
          <span>{isBn ? "হোম" : "Home"}</span>
        </Link>
        <Link href="/examinee" className={`flex flex-col items-center gap-0.5 text-[10px] font-semibold ${pathname.startsWith("/examinee") ? "text-[var(--color-brand-primary)]" : "text-[var(--color-text-muted)]"}`}>
          <LayoutDashboard className="h-5 w-5" />
          <span>{isBn ? "পরীক্ষার্থী" : "Examinee"}</span>
        </Link>
        <Link href="/scribe" className={`flex flex-col items-center gap-0.5 text-[10px] font-semibold ${pathname.startsWith("/scribe") ? "text-[var(--color-brand-primary)]" : "text-[var(--color-text-muted)]"}`}>
          <Users className="h-5 w-5" />
          <span>{isBn ? "স্রাইব" : "Scribe"}</span>
        </Link>
        <Link href="/authority" className={`flex flex-col items-center gap-0.5 text-[10px] font-semibold ${pathname.startsWith("/authority") ? "text-[var(--color-brand-primary)]" : "text-[var(--color-text-muted)]"}`}>
          <ClipboardCheck className="h-5 w-5" />
          <span>{isBn ? "কর্তৃপক্ষ" : "Authority"}</span>
        </Link>
        <Link href="/docs" className={`flex flex-col items-center gap-0.5 text-[10px] font-semibold ${pathname.startsWith("/docs") ? "text-[var(--color-brand-primary)]" : "text-[var(--color-text-muted)]"}`}>
          <FileText className="h-5 w-5" />
          <span>Docs</span>
        </Link>
      </nav>
    </div>
  );
}
