"use client";
import NextImage from "next/image";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import React, { Suspense, useEffect, useRef, useState } from "react";
import {
  Bell,
  BookOpen,
  Grid2x2,
  Home,
  LayoutDashboard,
  LifeBuoy,
  LogIn,
  LogOut,
  MessageSquareText,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Sparkles,
  Sun,
  Type,
  UserCircle2,
  X,
} from "lucide-react";
import { useApp } from "@/shared/components/AppContext";
import { ListenButton } from "@/components/ListenButton";
import { openHelpAssistant } from "@/components/HelpAssistantWidget";
import { useToast } from "@/components/ToastProvider";
import { BrandLogo } from "@/components/BrandLogo";
import { ACCOUNT_SIDEBAR, ROLE_SIDEBAR, ROLE_TOOLS, type RoleKey } from "@/components/RoleHome";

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
  const { pushToast } = useToast();
  const { user, lang, setLang, theme, setTheme, fontScale, setFontScale, logout } = useApp();
  const [collapsed, setCollapsed] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [fontOpen, setFontOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const [hash, setHash] = useState("");
  useEffect(() => {
    const sync = () => setHash(window.location.hash);
    sync();
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, [pathname, searchParams]);
  const menuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const fontRef = useRef<HTMLDivElement>(null);

  const isBn = lang === "bn";
  const isStaff = user?.role === "AUTHORITY" || user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";
  const linkClass = (active: boolean) =>
    `flex min-h-9 items-center gap-2.5 rounded-xl px-3 py-1.5 text-[13px] font-semibold transition-colors ${
      active
        ? "bg-[var(--color-brand-primary)] text-[var(--color-brand-primary-text)] shadow-sm"
        : "text-[var(--color-sidebar-text)] hover:bg-white/15 hover:text-white"
    }`;
  // Every signed-in role gets one clearly labelled home: its own dashboard.
  const myDashboard =
    user?.role === "SCRIBE"
      ? { href: "/scribe", bn: "আমার ড্যাশবোর্ড (শ্রুতিলিপিকার)", en: "My Dashboard (Scribe)" }
      : user?.role === "AUTHORITY"
        ? { href: "/authority?view=overview", bn: "আমার ড্যাশবোর্ড (কর্তৃপক্ষ)", en: "My Dashboard (Authority)" }
        : user?.role === "ADMIN" || user?.role === "SUPER_ADMIN"
          ? { href: "/authority?view=overview", bn: "আমার ড্যাশবোর্ড (অ্যাডমিন)", en: "My Dashboard (Admin)" }
          : { href: "/examinee", bn: "আমার ড্যাশবোর্ড (পরীক্ষার্থী)", en: "My Dashboard (Examinee)" };
  const navLink = (href: string, label: string, Icon: typeof Home, active: boolean) => (
    <Link
      key={href + label}
      href={href}
      prefetch
      aria-label={label}
      title={collapsed ? label : undefined}
      aria-current={active ? "page" : undefined}
      className={linkClass(active)}
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      {!collapsed && <span>{label}</span>}
    </Link>
  );
  const sectionLabel = (bn: string, en: string, first = false) =>
    !collapsed ? (
      <div className={`px-2.5 pb-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 ${first ? "pt-1.5" : "pt-2.5"}`}>
        {isBn ? bn : en}
      </div>
    ) : null;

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
    setTheme(theme === "dark" ? "light" : "dark");
  };

  const handleLogout = async () => {
    setProfileOpen(false);
    await logout();
    pushToast(isBn ? "লগআউট সফল হয়েছে।" : "Logged out successfully.", "success");
    router.push("/");
  };


  const initial = (user?.fullName?.[0] ?? user?.email?.[0] ?? "U").toUpperCase();

  return (
    <div className="flex h-full min-h-0 items-stretch gap-4 overflow-hidden">
      {/* Pinned Executive Sidebar (never scrolls away) */}
      <aside
        aria-label={isBn ? "ড্যাশবোর্ড সাইডবার" : "Dashboard sidebar"}
        className={`hidden h-full min-h-0 shrink-0 flex-col overflow-hidden rounded-2xl border border-[var(--color-sidebar-border)] bg-[var(--color-sidebar-bg)] text-[var(--color-sidebar-text)] shadow-lg transition-all duration-200 lg:flex no-print ${
          collapsed ? "w-[72px]" : "w-56"
        }`}
      >
        <div className="flex items-center justify-between border-b border-[var(--color-sidebar-border)] px-3.5 py-2.5">
          <Link href="/" aria-label={isBn ? "শ্রুতিসাথী হোম" : "ShrutiSathi home"} title={collapsed ? (isBn ? "শ্রুতিসাথী হোম" : "ShrutiSathi home") : undefined} className="flex items-center gap-2.5 overflow-hidden">
            <BrandLogo size={34} />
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
            aria-label={collapsed ? (isBn ? "সাইডবার বড় করুন" : "Expand sidebar") : isBn ? "সাইডবার ছোট করুন" : "Collapse sidebar"}
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        </div>

        <nav aria-label={isBn ? "ড্যাশবোর্ড মেনু" : "Dashboard menu"} className="scrollbar-hide mt-1 min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2.5 pb-1">
          {user ? (
            <>
              {sectionLabel("মেনু", "Menu", true)}
              {ROLE_SIDEBAR[user.role as RoleKey].map((item) => {
                const [path, query] = item.href.split("?");
                const [cleanPath, itemHash] = path.split("#");
                const params = new URLSearchParams(query ?? "");
                const active =
                  pathname === cleanPath &&
                  (itemHash ? hash === `#${itemHash}` : !hash) &&
                  [...params.entries()].every(([k, v]) => {
                    const current = searchParams?.get(k);
                    if (k === "view" || k === "tab") return (current ?? "overview") === v;
                    return current === v;
                  });
                return navLink(item.href, isBn ? item.bn : item.en, item.icon, active);
              })}
              {ROLE_TOOLS[user.role as RoleKey]?.length > 0 && (
                <>
                  {sectionLabel("টুলস", "Tools")}
                  {ROLE_TOOLS[user.role as RoleKey].map((item) => {
                    const [cleanPath, query] = item.href.split("?");
                    const params = new URLSearchParams(query ?? "");
                    const toolParam = params.get("tool");
                    const currentTool = searchParams?.get("tool") ?? (user.role === "SCRIBE" ? "centres" : "policy");
                    const active = pathname === cleanPath && !!toolParam && currentTool === toolParam;
                    return navLink(item.href, isBn ? item.bn : item.en, item.icon, active);
                  })}
                </>
              )}
              {sectionLabel("অ্যাকাউন্ট", "Account")}
              {ACCOUNT_SIDEBAR.filter((item) => !((user.role === "EXAMINEE" || user.role === "SCRIBE" || user.role === "ADMIN" || user.role === "SUPER_ADMIN") && item.href === "/support")).map((item) =>
                navLink(item.href, isBn ? item.bn : item.en, item.icon, pathname === item.href),
              )}
            </>
          ) : (
            <>
              {sectionLabel("অ্যাকাউন্ট", "Account", true)}
              {navLink("/login", isBn ? "লগইন করে ড্যাশবোর্ড খুলুন" : "Sign in to open your dashboard", LogIn, pathname === "/login")}
              {navLink("/settings", isBn ? "সেটিংস" : "Settings", Settings, pathname === "/settings")}
            </>
          )}

          {isStaff && (
            <>
              {sectionLabel("আরও", "More")}
              {navLink("/docs", isBn ? "ডক্স" : "Docs", BookOpen, pathname === "/docs")}
            </>
          )}
        </nav>

        <div className="mt-auto border-t border-[var(--color-sidebar-border)] p-2.5">
          <Link href="/" aria-label={isBn ? "হোম পেজ" : "Public site"} title={collapsed ? (isBn ? "হোম পেজ" : "Public site") : undefined} className="flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/15 hover:text-white">
            <Home className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{isBn ? "হোম পেজ" : "Public Site"}</span>}
          </Link>
        </div>
      </aside>

      {/* Right Column: Pinned Header + Independently Scrollable Content */}
      <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col gap-3 overflow-hidden">
        {/* Pinned Top Header */}
        <header className="relative z-30 flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] px-5 py-3.5 shadow-sm no-print">
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold text-[var(--color-text-primary)] sm:text-xl">{title}</h1>
            {subtitle && <p className="truncate text-xs text-[var(--color-text-muted)]">{subtitle}</p>}
          </div>

          {user && isStaff && (() => {
            const items = [
              ...(ROLE_SIDEBAR[user.role as RoleKey] ?? []),
              ...(ROLE_TOOLS[user.role as RoleKey] ?? []),
              ...ACCOUNT_SIDEBAR,
              { href: "/docs", bn: "ডক্স", en: "Docs", icon: BookOpen },
            ];
            const q = quickQuery.trim().toLowerCase();
            const hits = q
              ? items.filter((it) => it.en.toLowerCase().includes(q) || it.bn.toLowerCase().includes(q))
              : items.slice(0, 6);
            return (
              <div ref={searchRef} className="relative hidden min-w-[220px] max-w-xs flex-1 lg:block">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[var(--color-text-muted)]" aria-hidden="true" />
                <input
                  type="search"
                  value={quickQuery}
                  onFocus={() => setSearchOpen(true)}
                  onBlur={() => window.setTimeout(() => setSearchOpen(false), 160)}
                  onChange={(e) => { setQuickQuery(e.target.value); setSearchOpen(true); }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") { setSearchOpen(false); setQuickQuery(""); }
                    if (e.key === "Enter" && hits[0]) { router.push(hits[0].href); setSearchOpen(false); setQuickQuery(""); }
                  }}
                  placeholder={isBn ? "ড্যাশবোর্ডে খুঁজুন..." : "Quick search pages..."}
                  aria-label={isBn ? "ড্যাশবোর্ড কুইক সার্চ" : "Quick search dashboard"}
                  className="input-field h-8 rounded-full py-1 pl-8 pr-3 text-xs"
                />
                {searchOpen && (
                  <div className="absolute left-0 right-0 top-10 z-50 overflow-hidden rounded-2xl border border-[var(--color-border-strong)] bg-[var(--color-surface)] p-1.5 shadow-[var(--shadow-elevated)]">
                    {hits.length > 0 ? hits.slice(0, 7).map((it) => (
                      <Link
                        key={it.href + it.en}
                        href={it.href}
                        onMouseDown={(e) => { e.preventDefault(); router.push(it.href); setSearchOpen(false); setQuickQuery(""); }}
                        className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-bg-elevated)]"
                      >
                        <it.icon className="h-3.5 w-3.5 text-[var(--color-brand-primary)]" aria-hidden="true" />
                        <span>{isBn ? it.bn : it.en}</span>
                      </Link>
                    )) : (
                      <div className="px-3 py-2 text-xs text-[var(--color-text-muted)]">{isBn ? "কিছু পাওয়া যায়নি" : "No matching view"}</div>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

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

            <button type="button" onClick={cycleTheme} className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] hover:border-[var(--color-brand-primary)]" aria-label={theme === "dark" ? "Switch to Light mode" : "Switch to Dark mode"}>
              {theme === "dark" ? <Sun className="h-3.5 w-3.5 text-[#86d8a6]" /> : <Moon className="h-3.5 w-3.5 text-[var(--color-brand-primary)]" />}
            </button>

            {/* Notifications Bell Popover */}
            {user && (
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => { setNotifOpen(!notifOpen); setProfileOpen(false); }}
                  aria-label={isBn ? "নোটিফিকেশন" : "Notifications"}
                  aria-expanded={notifOpen}
                  className="relative inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] hover:border-[var(--color-brand-primary)]"
                >
                  <Bell className="h-3.5 w-3.5" />
                </button>
                {notifOpen && (
                  <div className="absolute right-0 top-10 z-50 w-72 rounded-2xl border border-[var(--color-border-strong)] bg-[var(--color-surface)] p-3 shadow-[var(--shadow-elevated)]">
                    <div className="border-b border-[var(--color-border)] pb-2 text-xs font-bold">
                      {isBn ? "নোটিফিকেশন" : "Notifications"}
                    </div>
                    <p className="mt-2 rounded-xl bg-[var(--color-bg-elevated)] p-2.5 text-xs text-[var(--color-text-secondary)]">
                      {isBn
                        ? "এই ডেমো সেশনে নতুন কোনো নোটিফিকেশন নেই। আপডেট আপনার ড্যাশবোর্ডেই দেখা যাবে।"
                        : "No new notifications in this demo session. Updates appear on your dashboard."}
                    </p>
                    <Link
                      href={isStaff ? "/authority?view=activity" : myDashboard.href}
                      onClick={() => setNotifOpen(false)}
                      className="mt-2.5 block rounded-xl bg-[var(--color-brand-primary)] py-1.5 text-center text-xs font-semibold text-[var(--color-brand-primary-text)]"
                    >
                      {isStaff
                        ? isBn ? "অ্যাক্টিভিটি লগ দেখুন" : "Open Activity Log"
                        : isBn ? "আমার ড্যাশবোর্ড খুলুন" : "Open My Dashboard"}
                    </Link>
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
                  {user.avatarUrl ? <NextImage unoptimized width={144} height={144} src={user.avatarUrl} alt="" className="h-full w-full object-cover" /> : initial}
                </button>

                {profileOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 top-11 z-50 w-64 rounded-2xl border border-[var(--color-border-strong)] bg-[var(--color-surface)] p-3 shadow-[var(--shadow-elevated)]"
                  >
                    <div className="flex items-center gap-3 border-b border-[var(--color-border)] pb-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--color-brand-primary)] text-sm font-bold text-[var(--color-brand-primary-text)]">
                        {user.avatarUrl ? <NextImage unoptimized width={144} height={144} src={user.avatarUrl} alt="" className="h-full w-full object-cover" /> : initial}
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
                      <Link href={myDashboard.href} role="menuitem" onClick={() => setProfileOpen(false)} className="flex items-center gap-2.5 rounded-xl px-3 py-2 hover:bg-[var(--color-surface-hover)]">
                        <LayoutDashboard className="h-4 w-4 text-[var(--color-brand-primary)]" />
                        <span>{isBn ? myDashboard.bn : myDashboard.en}</span>
                      </Link>
                      <Link href="/support" role="menuitem" onClick={() => setProfileOpen(false)} className="flex items-center gap-2.5 rounded-xl px-3 py-2 hover:bg-[var(--color-surface-hover)]">
                        <LifeBuoy className="h-4 w-4 text-[var(--color-brand-primary)]" />
                        <span>{isBn ? "সহায়তা ও অভিযোগ" : "Support & Reports"}</span>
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

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto pb-24 pr-1 lg:pb-6">
          {children}
        </div>
      </div>

      {/* Mobile Native App "More / Menu" Bottom Sheet (ALL role sidebar links cleanly accessible!) */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/55 backdrop-blur-xs lg:hidden no-print">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 cursor-default"
            onClick={() => setMobileMenuOpen(false)}
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-label={isBn ? "সব মেনু" : "All menu"}
            className="relative z-10 flex max-h-[75dvh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-[var(--color-border-strong)] bg-[var(--color-surface)] pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl"
          >
            <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-[var(--color-border-strong)]" aria-hidden="true" />
            <div className="flex items-center justify-between border-b border-[var(--color-border)] px-5 py-3">
              <h2 className="text-sm font-bold">{isBn ? "সব ফিচার ও মেনু" : "All Features & Menu"}</h2>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close"
                className="rounded-lg p-1.5 text-[var(--color-text-muted)] hover:bg-[var(--color-bg-elevated)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 overflow-y-auto p-4 text-xs">
              {user && ROLE_SIDEBAR[user.role as RoleKey].map((item) => (
                <Link
                  key={item.href + item.en}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-3 font-semibold text-[var(--color-text-primary)]"
                >
                  <item.icon className="h-4 w-4 shrink-0 text-[var(--color-brand-primary)]" aria-hidden="true" />
                  <span className="truncate">{isBn ? item.bn : item.en}</span>
                </Link>
              ))}
              {user && ROLE_TOOLS[user.role as RoleKey]?.map((item) => (
                <Link
                  key={item.href + item.en}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-3 font-semibold text-[var(--color-text-primary)]"
                >
                  <item.icon className="h-4 w-4 shrink-0 text-[var(--color-brand-accent)]" aria-hidden="true" />
                  <span className="truncate">{isBn ? item.bn : item.en}</span>
                </Link>
              ))}
              <Link href="/docs" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-3 font-semibold">
                <BookOpen className="h-4 w-4 shrink-0 text-[var(--color-brand-primary)]" aria-hidden="true" />
                <span>{isBn ? "ডক্স" : "Docs"}</span>
              </Link>
              <Link href="/" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-3 font-semibold">
                <Home className="h-4 w-4 shrink-0 text-[var(--color-brand-primary)]" aria-hidden="true" />
                <span>{isBn ? "পাবলিক সাইট" : "Public Site"}</span>
              </Link>
              {user && (
                <button
                  type="button"
                  onClick={() => { setMobileMenuOpen(false); void handleLogout(); }}
                  className="col-span-2 flex items-center justify-center gap-2 rounded-xl border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] px-3 py-3 font-semibold text-[var(--color-danger)]"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>{isBn ? "সাইন আউট" : "Sign out"}</span>
                </button>
              )}
            </div>
          </section>
        </div>
      )}

      {/* Native Mobile App Bottom Navigation Bar (Foodpanda/bKash-style 5-tab bar) */}
      <nav
        aria-label={isBn ? "মোবাইল মেনু" : "Mobile navigation"}
        className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-[var(--color-border)] bg-[var(--color-surface)]/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-4px_24px_-8px_rgba(0,0,0,0.18)] backdrop-blur-md lg:hidden no-print"
      >
        {(user
          ? [
              { href: myDashboard.href, bn: "হোম", en: "Home", Icon: LayoutDashboard, active: pathname === myDashboard.href.split("?")[0] },
              { action: "menu" as const, bn: "মেনু", en: "Menu", Icon: Grid2x2, active: mobileMenuOpen },
              { action: "help" as const, bn: "হেল্প", en: "Help", Icon: MessageSquareText, active: false },
              { href: "/profile", bn: "প্রোফাইল", en: "Profile", Icon: UserCircle2, active: pathname === "/profile" },
              { href: "/settings", bn: "সেটিংস", en: "Settings", Icon: Settings, active: pathname === "/settings" },
            ]
          : [
              { href: "/", bn: "হোম", en: "Home", Icon: Home, active: pathname === "/" },
              { href: "/features", bn: "টুলস", en: "Tools", Icon: Sparkles, active: pathname === "/features" },
              { action: "help" as const, bn: "হেল্প", en: "Help", Icon: MessageSquareText, active: false },
              { href: "/login", bn: "লগইন", en: "Sign in", Icon: LogIn, active: pathname === "/login" },
              { href: "/settings", bn: "সেটিংস", en: "Settings", Icon: Settings, active: pathname === "/settings" },
            ]
        ).map((item) => {
          const { bn, en, Icon, active } = item;
          const cls = `flex min-h-12 min-w-14 flex-col items-center justify-center gap-0.5 rounded-xl px-1.5 py-1 text-[10px] font-semibold transition ${
            active ? "text-[var(--color-brand-primary)]" : "text-[var(--color-text-muted)]"
          }`;
          const inner = (
            <>
              <span className={`flex h-7 w-11 items-center justify-center rounded-full transition ${active ? "bg-[var(--color-success-bg)]" : ""}`}>
                <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <span>{isBn ? bn : en}</span>
            </>
          );
          if ("action" in item) {
            return (
              <button
                key={en}
                type="button"
                onClick={item.action === "help" ? openHelpAssistant : () => setMobileMenuOpen(true)}
                aria-label={isBn ? bn : en}
                className={cls}
              >
                {inner}
              </button>
            );
          }
          return (
            <Link key={item.href + en} href={item.href} aria-label={isBn ? bn : en} aria-current={active ? "page" : undefined} className={cls}>
              {inner}
            </Link>
          );
        })}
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
