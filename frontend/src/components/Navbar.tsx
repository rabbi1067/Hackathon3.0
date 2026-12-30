"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  ChevronDown,
  Contrast,
  Globe,
  LogOut,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  UserCheck,
  X,
} from "lucide-react";
import { useApp } from "@/shared/components/AppContext";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme, lang, setLang, fontScale, setFontScale, user, logout } = useApp();
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isBn = lang === "bn";

  const cycleTheme = () => {
    if (theme === "dark") setTheme("high-contrast");
    else if (theme === "high-contrast") setTheme("light");
    else setTheme("dark");
  };

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  const dashboardHref =
    user?.role === "AUTHORITY" || user?.role === "ADMIN"
      ? "/authority"
      : user?.role === "SCRIBE"
        ? "/scribe"
        : "/examinee";

  return (
    <header className="sticky top-0 z-50 px-3 pt-3 sm:px-6 no-print">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
        {/* Brand mark */}
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-full border border-[var(--color-border)] bg-[var(--color-pill-bg)] px-4 py-2 text-white shadow-lg backdrop-blur-xl"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#00a3a8] to-[#f2b544] text-[#070d18]">
            <ShieldCheck className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
          <span className="leading-tight">
            <span className="block text-sm font-bold tracking-tight text-white">
              {isBn ? "শ্রুতিসাথী" : "ShrutiSathi"}
            </span>
            <span className="block text-[10px] font-medium text-teal-300">
              SDG 10 • Target 10.2
            </span>
          </span>
        </Link>

        {/* Center pill navigation (inspired by reference screenshot) */}
        <nav
          aria-label={isBn ? "প্রধান নেভিগেশন" : "Primary navigation"}
          className="hidden items-center gap-1 rounded-full border border-white/10 bg-[var(--color-pill-bg)] px-3 py-1.5 text-sm font-medium text-slate-100 shadow-2xl backdrop-blur-xl lg:flex"
          onMouseLeave={() => setOpenMenu(null)}
        >
          <Link
            href="/"
            className={`relative rounded-full px-3.5 py-1.5 transition hover:text-white ${
              pathname === "/" ? "text-white" : "text-slate-300"
            }`}
          >
            {isBn ? "হোম" : "Home"}
            {pathname === "/" && (
              <span className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-[#f2b544]" />
            )}
          </Link>

          {/* Services dropdown */}
          <div className="relative" onMouseEnter={() => setOpenMenu("services")}>
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === "services" ? null : "services")}
              aria-expanded={openMenu === "services"}
              className={`relative inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 transition hover:text-white ${
                pathname.startsWith("/examinee") || pathname.startsWith("/scribe") || pathname.startsWith("/authority")
                  ? "text-white"
                  : "text-slate-300"
              }`}
            >
              {isBn ? "সেবাসমূহ" : "Services"}
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              {(pathname.startsWith("/examinee") || pathname.startsWith("/scribe") || pathname.startsWith("/authority")) && (
                <span className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-[#f2b544]" />
              )}
            </button>
            {openMenu === "services" && (
              <div className="absolute left-0 top-full mt-2 w-64 rounded-2xl border border-white/10 bg-[#0b1320]/95 p-2 shadow-2xl backdrop-blur-xl">
                <Link href="/examinee" onClick={() => setOpenMenu(null)} className="block rounded-xl px-3.5 py-2.5 hover:bg-white/10">
                  <div className="text-sm font-semibold text-white">{isBn ? "পরীক্ষার্থী পোর্টাল" : "Examinee Portal"}</div>
                  <div className="text-xs text-slate-400">{isBn ? "আবেদন, ম্যাচিং ও ৭-দিনের প্রস্তুতি" : "Requests, matching & readiness"}</div>
                </Link>
                <Link href="/scribe" onClick={() => setOpenMenu(null)} className="block rounded-xl px-3.5 py-2.5 hover:bg-white/10">
                  <div className="text-sm font-semibold text-white">{isBn ? "শ্রুতিলিপিকার পোর্টাল" : "Scribe Portal"}</div>
                  <div className="text-xs text-slate-400">{isBn ? "অ্যাসাইনমেন্ট গ্রহণ ও সেফগার্ডিং" : "Accept invites & safeguarding"}</div>
                </Link>
                <Link href="/authority" onClick={() => setOpenMenu(null)} className="block rounded-xl px-3.5 py-2.5 hover:bg-white/10">
                  <div className="text-sm font-semibold text-white">{isBn ? "কর্তৃপক্ষ ড্যাশবোর্ড" : "Authority Dashboard"}</div>
                  <div className="text-xs text-slate-400">{isBn ? "যাচাই, অনুমোদন ও অডিট লগ" : "Review, approve & audit trail"}</div>
                </Link>
              </div>
            )}
          </div>

          <Link
            href="/#policy-simulator"
            className="relative rounded-full px-3.5 py-1.5 text-slate-300 transition hover:text-white"
          >
            {isBn ? "পলিসি ইঞ্জিন" : "Policy Engine"}
          </Link>

          <Link
            href="/roadmap"
            className={`relative rounded-full px-3.5 py-1.5 transition hover:text-white ${
              pathname === "/roadmap" ? "text-white" : "text-slate-300"
            }`}
          >
            {isBn ? "রোডম্যাপ" : "Roadmap"}
            {pathname === "/roadmap" && (
              <span className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-[#f2b544]" />
            )}
          </Link>

          <Link
            href="/docs"
            className={`relative rounded-full px-3.5 py-1.5 transition hover:text-white ${
              pathname === "/docs" ? "text-white" : "text-slate-300"
            }`}
          >
            {isBn ? "ডক্স" : "Docs"}
            {pathname === "/docs" && (
              <span className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-[#f2b544]" />
            )}
          </Link>
        </nav>

        {/* Right controls: A11y + Lang + Auth */}
        <div className="flex items-center gap-1.5 rounded-full border border-white/10 bg-[var(--color-pill-bg)] px-2.5 py-1.5 shadow-lg backdrop-blur-xl">
          <button
            type="button"
            onClick={() => setLang(lang === "bn" ? "en" : "bn")}
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-slate-200 transition hover:bg-white/10 hover:text-white"
            aria-label="Toggle language between Bangla and English"
            title="Language"
          >
            <Globe className="h-3.5 w-3.5 text-teal-300" aria-hidden="true" />
            <span>{lang === "bn" ? "EN" : "বাং"}</span>
          </button>

          <button
            type="button"
            onClick={cycleTheme}
            className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold text-slate-200 transition hover:bg-white/10 hover:text-white"
            aria-label={`Switch contrast theme (current: ${theme})`}
            title={`Theme: ${theme}`}
          >
            {theme === "dark" && <Moon className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />}
            {theme === "high-contrast" && <Contrast className="h-3.5 w-3.5 text-yellow-300" aria-hidden="true" />}
            {theme === "light" && <Sun className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />}
          </button>

          <button
            type="button"
            onClick={() => setFontScale(fontScale >= 1.2 ? 1.0 : fontScale + 0.1)}
            className="hidden rounded-full px-2 py-1 text-xs font-bold text-slate-200 transition hover:bg-white/10 sm:inline-flex"
            aria-label={`Adjust text size (current ${Math.round(fontScale * 100)}%)`}
            title="Text size"
          >
            A{fontScale > 1.0 ? "+" : ""}
          </button>

          {user ? (
            <div className="hidden items-center gap-1.5 sm:flex">
              <Link
                href={dashboardHref}
                className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/20 px-3 py-1 text-xs font-semibold text-teal-200 transition hover:bg-teal-500/30"
              >
                <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{user.role}</span>
              </Link>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="rounded-full p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-red-300"
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="hidden rounded-full bg-[#00a3a8] px-3.5 py-1 text-xs font-semibold text-white transition hover:bg-[#00b8be] sm:inline-flex"
            >
              {isBn ? "লগইন" : "Sign In"}
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="rounded-full p-1.5 text-slate-200 hover:bg-white/10 lg:hidden"
            aria-label="Toggle mobile menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="mx-auto mt-2 max-w-7xl rounded-2xl border border-white/10 bg-[#0b1320]/95 p-4 text-sm text-slate-100 shadow-2xl backdrop-blur-xl lg:hidden">
          <div className="flex flex-col gap-2">
            <Link href="/" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 hover:bg-white/10">{isBn ? "হোম" : "Home"}</Link>
            <Link href="/examinee" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 hover:bg-white/10">{isBn ? "পরীক্ষার্থী পোর্টাল" : "Examinee Portal"}</Link>
            <Link href="/scribe" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 hover:bg-white/10">{isBn ? "শ্রুতিলিপিকার পোর্টাল" : "Scribe Portal"}</Link>
            <Link href="/authority" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 hover:bg-white/10">{isBn ? "কর্তৃপক্ষ ড্যাশবোর্ড" : "Authority Dashboard"}</Link>
            <Link href="/roadmap" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 hover:bg-white/10">{isBn ? "রোডম্যাপ" : "Roadmap"}</Link>
            <Link href="/docs" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 hover:bg-white/10">{isBn ? "ডকুমেন্টেশন (/docs)" : "Documentation (/docs)"}</Link>
            {user ? (
              <button type="button" onClick={() => { setMobileOpen(false); void handleLogout(); }} className="rounded-xl px-3 py-2 text-left text-red-300 hover:bg-white/10">
                {isBn ? "লগআউট" : "Sign Out"} ({user.role})
              </button>
            ) : (
              <Link href="/login" onClick={() => setMobileOpen(false)} className="mt-1 rounded-xl bg-[#00a3a8] px-3 py-2 text-center font-semibold text-white">
                {isBn ? "লগইন / ডেমো অ্যাক্সেস" : "Sign In / Demo Access"}
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
