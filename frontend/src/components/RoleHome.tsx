"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import {
  Activity,
  Award,
  BarChart3,
  Building2,
  CalendarClock,
  ClipboardCheck,
  EyeOff,
  FileSearch,
  Gauge,
  LifeBuoy,
  MessageSquare,
  Mic,
  QrCode,
  ClipboardList,
  HeartHandshake,
  LayoutDashboard,
  LifeBuoy as LifeBuoyIcon,
  ListChecks,
  Search,
  Settings,
  ShieldAlert,
  SlidersHorizontal,
  UserCircle2,
  Users,
  Sparkles,
  Volume2,
  Wand2,
} from "lucide-react";

/**
 * Shared role-dashboard building blocks: identity header, real-data stat
 * cards, and the per-role feature grid. Features that run on synthetic
 * in-browser data are labelled "Demo"; entries that open a working
 * dashboard view are labelled "Live". /features stays the full overview.
 */

export type RoleKey = "EXAMINEE" | "SCRIBE" | "AUTHORITY" | "ADMIN" | "SUPER_ADMIN";

export interface RoleFeature {
  href: string;
  icon: typeof Gauge;
  titleBn: string;
  titleEn: string;
  descBn: string;
  descEn: string;
  kind: "live" | "demo";
}

export const ROLE_FEATURES: Record<RoleKey, RoleFeature[]> = {
  EXAMINEE: [
    { href: "/features#compatibility", icon: Gauge, kind: "demo", titleBn: "ম্যাচিং সামঞ্জস্য", titleEn: "Compatibility matching", descBn: "বিষয়, সিম্বল ও লেখার গতি", descEn: "Subject, symbol & writing speed" },
    { href: "/features#counterfactual", icon: Sparkles, kind: "demo", titleBn: "ম্যাচ না পেলে কারণ", titleEn: "Why no match?", descBn: "কী বদলালে ম্যাচ পাওয়া যাবে", descEn: "What would unlock a match" },
    { href: "/features#panic", icon: ShieldAlert, kind: "demo", titleBn: "পরীক্ষার দিনের সুরক্ষা", titleEn: "Panic shield", descBn: "T-2 ঘণ্টা চেক-ইন ও ব্যাকআপ", descEn: "T-2h check-in & backup" },
    { href: "/features#qr", icon: QrCode, kind: "demo", titleBn: "QR পরীক্ষা পাস", titleEn: "QR exam pass", descBn: "ব্যক্তিগত তথ্য ছাড়া পাস", descEn: "Zero-PII pass preview" },
    { href: "/features#voice", icon: Mic, kind: "demo", titleBn: "ভয়েসে আবেদন", titleEn: "Voice intake", descBn: "খসড়া — আপনি নিশ্চিত করবেন", descEn: "Draft — you confirm" },
    { href: "/features#pacing", icon: Volume2, kind: "demo", titleBn: "ডিকটেশন অনুশীলন", titleEn: "Pacing practice", descBn: "ধীরে বলার অনুশীলন", descEn: "Dictation pace practice" },
    { href: "/features#bundle", icon: Wand2, kind: "demo", titleBn: "সহায়তা প্যাকেজ", titleEn: "Accommodation bundle", descBn: "প্রয়োজনীয় সুবিধা বাছুন", descEn: "Pick needed accommodations" },
  ],
  SCRIBE: [
    { href: "/features#panic", icon: ShieldAlert, kind: "demo", titleBn: "পরীক্ষার দিনের চেক-ইন", titleEn: "Exam-day check-in", descBn: "T-2 ঘণ্টা উপস্থিতি নিশ্চিত", descEn: "Confirm T-2h presence" },
    { href: "/features#certificate", icon: Award, kind: "demo", titleBn: "ECA সনদ", titleEn: "ECA certificate", descBn: "স্বেচ্ছাসেবক সনদের প্রিভিউ", descEn: "Volunteer certificate preview" },
    { href: "/features#chat", icon: MessageSquare, kind: "demo", titleBn: "AAC দ্রুত বার্তা", titleEn: "AAC preset chips", descBn: "এক ট্যাপে তৈরি বার্তা", descEn: "One-tap preset messages" },
    { href: "/support", icon: CalendarClock, kind: "live", titleBn: "সময়সূচি (availability)", titleEn: "Availability", descBn: "কখন পাওয়া যাবেন জানান", descEn: "Set when you are available" },
  ],
  AUTHORITY: [
    { href: "/features#policy", icon: SlidersHorizontal, kind: "demo", titleBn: "নীতিমালা সিমুলেটর", titleEn: "Policy simulator / diff", descBn: "নিয়ম বদলালে প্রভাব দেখুন", descEn: "See impact of rule changes" },
    { href: "/authority?view=review", icon: EyeOff, kind: "live", titleBn: "ব্লাইন্ড রিভিউ", titleEn: "Blind review", descBn: "নাম লুকিয়ে সিদ্ধান্ত", descEn: "Decide with names hidden" },
    { href: "/authority?view=analytics", icon: BarChart3, kind: "live", titleBn: "রিপোর্ট ও অ্যানালিটিক্স", titleEn: "Analytics", descBn: "আসল আবেদনের হিসাব", descEn: "Counts from real requests" },
    { href: "/authority?view=activity", icon: Activity, kind: "live", titleBn: "অডিট লগ", titleEn: "Audit log", descBn: "কে কী করেছেন, যাচাইযোগ্য", descEn: "Who did what, verifiable" },
    { href: "/features#panic", icon: LifeBuoy, kind: "demo", titleBn: "SOS আগ্রহ (সিমুলেটেড)", titleEn: "SOS interests (simulated)", descBn: "স্বেচ্ছাসেবক আগ্রহের ডেমো", descEn: "Volunteer-interest demo" },
  ],
  ADMIN: [
    { href: "/authority?view=review", icon: ClipboardCheck, kind: "live", titleBn: "রিভিউ ও সিমুলেটেড SMS", titleEn: "Reviews & simulated SMS", descBn: "সম্মতির ডেমো SMS এখানে", descEn: "Guardian consent demo SMS" },
    { href: "/authority?view=users", icon: Gauge, kind: "live", titleBn: "ইউজার ব্যবস্থাপনা", titleEn: "User management", descBn: "ভূমিকা, ব্লক, যাচাই", descEn: "Roles, blocking, verification" },
    { href: "/authority?view=requests", icon: ClipboardCheck, kind: "live", titleBn: "সব আবেদন", titleEn: "All requests", descBn: "আবেদন দেখুন ও ঠিক করুন", descEn: "Inspect and fix requests" },
    { href: "/features#policy", icon: SlidersHorizontal, kind: "demo", titleBn: "নীতিমালা সিমুলেটর", titleEn: "Policy simulator / diff", descBn: "নিয়ম বদলালে প্রভাব দেখুন", descEn: "See impact of rule changes" },
    { href: "/authority?view=analytics", icon: BarChart3, kind: "live", titleBn: "রিপোর্ট ও অ্যানালিটিক্স", titleEn: "Analytics", descBn: "আসল আবেদনের হিসাব", descEn: "Counts from real requests" },
    { href: "/authority?view=activity", icon: Activity, kind: "live", titleBn: "অডিট লগ", titleEn: "Audit log", descBn: "কে কী করেছেন, যাচাইযোগ্য", descEn: "Who did what, verifiable" },
    { href: "/authority?view=sos", icon: LifeBuoy, kind: "live", titleBn: "SOS আগ্রহ", titleEn: "SOS interests", descBn: "সিন্থেটিক ডেমো আগ্রহের তালিকা", descEn: "Synthetic demo interest list" },
  ],
  SUPER_ADMIN: [
    { href: "/authority?view=review", icon: ClipboardCheck, kind: "live", titleBn: "রিভিউ ও সিমুলেটেড SMS", titleEn: "Reviews & simulated SMS", descBn: "সম্মতির ডেমো SMS এখানে", descEn: "Guardian consent demo SMS" },
    { href: "/authority?view=users", icon: Gauge, kind: "live", titleBn: "ইউজার ব্যবস্থাপনা", titleEn: "User management", descBn: "ভূমিকা, ব্লক, যাচাই", descEn: "Roles, blocking, verification" },
    { href: "/authority?view=requests", icon: ClipboardCheck, kind: "live", titleBn: "সব আবেদন", titleEn: "All requests", descBn: "আবেদন দেখুন ও ঠিক করুন", descEn: "Inspect and fix requests" },
    { href: "/features#policy", icon: SlidersHorizontal, kind: "demo", titleBn: "নীতিমালা সিমুলেটর", titleEn: "Policy simulator / diff", descBn: "নিয়ম বদলালে প্রভাব দেখুন", descEn: "See impact of rule changes" },
    { href: "/authority?view=analytics", icon: BarChart3, kind: "live", titleBn: "রিপোর্ট ও অ্যানালিটিক্স", titleEn: "Reports & analytics", descBn: "আসল আবেদনের হিসাব", descEn: "Counts from real requests" },
    { href: "/authority?view=activity", icon: Activity, kind: "live", titleBn: "অডিট লগ", titleEn: "Audit log", descBn: "কে কী করেছেন, যাচাইযোগ্য", descEn: "Who did what, verifiable" },
    { href: "/authority?view=sos", icon: LifeBuoy, kind: "live", titleBn: "SOS আগ্রহ", titleEn: "SOS interests", descBn: "সিন্থেটিক ডেমো আগ্রহের তালিকা", descEn: "Synthetic demo interest list" },
  ],
};

export const ROLE_LABEL: Record<RoleKey, { bn: string; en: string }> = {
  EXAMINEE: { bn: "পরীক্ষার্থী", en: "Examinee" },
  SCRIBE: { bn: "শ্রুতিলিপিকার", en: "Scribe" },
  AUTHORITY: { bn: "পরীক্ষা কর্তৃপক্ষ", en: "Exam Authority" },
  ADMIN: { bn: "অ্যাডমিন", en: "Admin" },
  SUPER_ADMIN: { bn: "সুপার অ্যাডমিন", en: "Super Admin" },
};

export function cleanDisplayName(name: string): string {
  return name
    .replace(/\s*\([^)]*(demo|ineligible|backup|exam authority)[^)]*\)/gi, "")
    .replace(/\s*—\s*ক্লাস\s*[০-৯0-9]+/gi, "")
    .trim();
}

export function RoleHero({
  isBn,
  name,
  role,
  subtitleBn,
  subtitleEn,
  actions,
}: {
  isBn: boolean;
  name: string;
  role: RoleKey;
  subtitleBn: string;
  subtitleEn: string;
  actions?: ReactNode;
}) {
  const initial = (name?.[0] ?? "U").toUpperCase();
  return (
    <section className="saas-card flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
      <div className="flex min-w-0 items-center gap-4">
        <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--color-brand-primary)] text-lg font-bold text-[var(--color-brand-primary-text)]">
          {initial}
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-lg font-bold sm:text-xl">{name}</h2>
            <span className="status-badge status-success text-[10px]">
              {isBn ? ROLE_LABEL[role].bn : ROLE_LABEL[role].en}
            </span>
          </div>
          <p className="mt-0.5 text-sm text-[var(--color-text-secondary)]">{isBn ? subtitleBn : subtitleEn}</p>
        </div>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </section>
  );
}

export function StatCards({
  isBn,
  stats,
}: {
  isBn: boolean;
  stats: Array<{ labelBn: string; labelEn: string; value: string; hintBn?: string; hintEn?: string }>;
}) {
  return (
    <section className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label={isBn ? "সারসংক্ষেপ" : "Summary"}>
      {stats.map((s) => (
        <div key={s.labelEn} className="saas-card p-5">
          <div className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
            {isBn ? s.labelBn : s.labelEn}
          </div>
          <div className="mt-2 break-words text-xl font-bold sm:text-2xl">{s.value}</div>
          {(s.hintBn || s.hintEn) && (
            <div className="mt-1 text-xs text-[var(--color-text-muted)]">{isBn ? s.hintBn : s.hintEn}</div>
          )}
        </div>
      ))}
    </section>
  );
}

export function RoleFeatureGrid({ isBn, role }: { isBn: boolean; role: RoleKey }) {
  return (
    <section aria-label={isBn ? "আপনার টুলস" : "Your tools"} className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold">{isBn ? "আপনার টুলস" : "Your tools"}</h2>
        <Link href="/features" className="text-link text-xs">
          {isBn ? "সব সুবিধা একসাথে →" : "All features overview →"}
        </Link>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ROLE_FEATURES[role].map((f) => (
          <Link
            key={f.href + f.titleEn}
            href={f.href}
            className="saas-card group flex items-start gap-3 p-4 transition hover:border-[var(--color-brand-primary)]"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--color-success-bg)] text-[var(--color-brand-primary)]">
              <f.icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold">{isBn ? f.titleBn : f.titleEn}</span>
                <span className={`status-badge text-[9px] ${f.kind === "live" ? "status-success" : "status-warning"}`}>
                  {f.kind === "live" ? (isBn ? "লাইভ" : "Live") : isBn ? "ডেমো" : "Demo"}
                </span>
              </span>
              <span className="mt-0.5 block text-xs text-[var(--color-text-muted)]">{isBn ? f.descBn : f.descEn}</span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

export interface SidebarItem {
  href: string;
  icon: typeof Gauge;
  bn: string;
  en: string;
  demo?: boolean;
}

/** Per-role sidebar structure. Demo items open labelled demo sections on
 *  /features; the rest open working dashboard views. No dead links. */
export const ROLE_SIDEBAR: Record<RoleKey, SidebarItem[]> = {
  EXAMINEE: [
    { href: "/examinee?tab=overview", icon: LayoutDashboard, bn: "ওভারভিউ", en: "Overview" },
    { href: "/examinee?tab=scribes", icon: Search, bn: "শ্রুতিলেখক ও আস্থা", en: "Scribe & Trust" },
    { href: "/examinee?tab=checklist", icon: ListChecks, bn: "প্রস্তুতি ও চেক-ইন", en: "Readiness & Check-in" },
    { href: "/examinee?tab=analytics", icon: BarChart3, bn: "অ্যানালিটিক্স", en: "Analytics" },
    { href: "/support", icon: LifeBuoyIcon, bn: "সহায়তা ও রিপোর্ট", en: "Support & Reports" },
  ],
  SCRIBE: [
    { href: "/scribe?tab=overview", icon: LayoutDashboard, bn: "ওভারভিউ", en: "Overview" },
    { href: "/scribe?tab=invitations", icon: ClipboardList, bn: "আমন্ত্রণ", en: "Invitations" },
    { href: "/scribe?tab=analytics", icon: BarChart3, bn: "অ্যানালিটিক্স", en: "Analytics" },
    { href: "/scribe?tab=notices", icon: FileSearch, bn: "পরীক্ষার নোটিশ", en: "Notices" },
    { href: "/support", icon: CalendarClock, bn: "উপলব্ধতা ও সহায়তা", en: "Availability & Support" },
  ],
  AUTHORITY: [
    { href: "/authority?view=overview", icon: LayoutDashboard, bn: "ওভারভিউ", en: "Overview" },
    { href: "/authority?view=review", icon: EyeOff, bn: "রিভিউ", en: "Reviews" },
    { href: "/authority?view=analytics", icon: BarChart3, bn: "অ্যানালিটিক্স", en: "Analytics" },
    { href: "/authority?view=activity", icon: Activity, bn: "অডিট লেজার", en: "Audit ledger" },
  ],
  ADMIN: [
    { href: "/authority?view=overview", icon: LayoutDashboard, bn: "ওভারভিউ", en: "Overview" },
    { href: "/authority?view=review", icon: EyeOff, bn: "রিভিউ", en: "Reviews" },
    { href: "/authority?view=users", icon: Users, bn: "ইউজার", en: "Users" },
    { href: "/authority?view=requests", icon: ClipboardList, bn: "রিকোয়েস্ট", en: "Requests" },
    { href: "/authority?view=analytics", icon: BarChart3, bn: "রিপোর্ট ও অ্যানালিটিক্স", en: "Reports & analytics" },
    { href: "/authority?view=activity", icon: Activity, bn: "অ্যাক্টিভিটি লগ", en: "Activity log" },
    { href: "/authority?view=sos", icon: HeartHandshake, bn: "SOS আগ্রহ", en: "SOS interests" },
    { href: "/authority?view=stories", icon: MessageSquare, bn: "সফলতার গল্প", en: "Stories" },
  ],
  SUPER_ADMIN: [
    { href: "/authority?view=overview", icon: LayoutDashboard, bn: "ওভারভিউ", en: "Overview" },
    { href: "/authority?view=review", icon: EyeOff, bn: "রিভিউ", en: "Reviews" },
    { href: "/authority?view=users", icon: Users, bn: "ইউজার", en: "Users" },
    { href: "/authority?view=requests", icon: ClipboardList, bn: "রিকোয়েস্ট", en: "Requests" },
    { href: "/authority?view=analytics", icon: BarChart3, bn: "রিপোর্ট ও অ্যানালিটিক্স", en: "Reports & analytics" },
    { href: "/authority?view=activity", icon: Activity, bn: "অ্যাক্টিভিটি লগ", en: "Activity log" },
    { href: "/authority?view=sos", icon: HeartHandshake, bn: "SOS আগ্রহ", en: "SOS interests" },
    { href: "/authority?view=stories", icon: MessageSquare, bn: "সফলতার গল্প", en: "Stories" },
  ],
};

export const ROLE_TOOLS: Record<RoleKey, SidebarItem[]> = {
  EXAMINEE: [
    { href: "/features?tool=policy", icon: SlidersHorizontal, bn: "পলিসি সিমুলেটর", en: "Policy simulator" },
    { href: "/features?tool=notice", icon: FileSearch, bn: "পরীক্ষার নোটিশ", en: "Notices" },
    { href: "/features?tool=centres", icon: QrCode, bn: "কেন্দ্র ও QR পাস", en: "Centre & QR pass" },
    { href: "/features?tool=voice", icon: Mic, bn: "ভয়েস ড্রাফট", en: "Voice draft" },
  ],
  SCRIBE: [
    { href: "/features?tool=centres", icon: Building2, bn: "কেন্দ্রের সুবিধা", en: "Centre access" },
    { href: "/features?tool=certificate", icon: Award, bn: "ECA সনদ", en: "ECA certificate" },
    { href: "/features?tool=pacing", icon: Volume2, bn: "ডিকটেশন গতি", en: "Dictation pace" },
  ],
  AUTHORITY: [
    { href: "/features?tool=policy", icon: SlidersHorizontal, bn: "পলিসি সিমুলেটর", en: "Policy simulator" },
    { href: "/features?tool=notice", icon: FileSearch, bn: "পরীক্ষার নোটিশ", en: "Notices" },
    { href: "/features?tool=centres", icon: Building2, bn: "কেন্দ্রের সুবিধা", en: "Centre access" },
  ],
  ADMIN: [
    { href: "/features?tool=policy", icon: SlidersHorizontal, bn: "পলিসি সিমুলেটর", en: "Policy simulator" },
    { href: "/features?tool=notice", icon: FileSearch, bn: "পরীক্ষার নোটিশ", en: "Notices" },
    { href: "/features?tool=centres", icon: Building2, bn: "কেন্দ্রের সুবিধা", en: "Centre access" },
  ],
  SUPER_ADMIN: [
    { href: "/features?tool=policy", icon: SlidersHorizontal, bn: "পলিসি সিমুলেটর", en: "Policy simulator" },
    { href: "/features?tool=notice", icon: FileSearch, bn: "পরীক্ষার নোটিশ", en: "Notices" },
    { href: "/features?tool=centres", icon: Building2, bn: "কেন্দ্রের সুবিধা", en: "Centre access" },
  ],
};

export const ACCOUNT_SIDEBAR: SidebarItem[] = [
  { href: "/profile", icon: UserCircle2, bn: "প্রোফাইল", en: "Profile" },
  { href: "/settings", icon: Settings, bn: "সেটিংস", en: "Settings" },
  { href: "/support", icon: LifeBuoyIcon, bn: "সহায়তা", en: "Support" },
];
