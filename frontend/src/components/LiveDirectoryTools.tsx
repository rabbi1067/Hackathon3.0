"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  Building2,
  ClipboardList,
  Edit3,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  Volume2,
  XCircle,
} from "lucide-react";
import { useApp } from "@/shared/components/AppContext";
import { useToast } from "@/components/ToastProvider";
import { apiRequest, ApiClientError } from "@/shared/lib/api";
import { useFocusTrap } from "@/shared/lib/useFocusTrap";

interface SimResult {
  outcome: string;
  extraTimeMinutes: number;
  explanationBn: string;
  explanationEn: string;
  policyVersion?: string;
}

interface CentreItem {
  id: string;
  name: string;
  area: string;
  seats: number;
  ramp: boolean;
  lift: boolean;
  quietRoom: boolean;
  largePrint: boolean;
  verified: boolean;
}

interface NoticeItem {
  id: string;
  title: string;
  body: string;
  examLevel: string;
  published: boolean;
  createdAt: string;
}

/* -------------------------------------------------------------------------- */
/* 1. LIVE POLICY SIMULATOR (real backend POST /api/v1/policies/simulate)     */
/* -------------------------------------------------------------------------- */
export function LivePolicySimulator() {
  const { lang } = useApp();
  const t = (bn: string, en: string) => (lang === "bn" ? bn : en);
  const [examLevel, setExamLevel] = useState<"JSC" | "SSC" | "HSC" | "UNIVERSITY">("SSC");
  const [grade, setGrade] = useState<number>(8);
  const [duration, setDuration] = useState<number>(180);
  const [result, setResult] = useState<SimResult | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setBusy(true);
      try {
        const res = await apiRequest<SimResult>("/api/v1/policies/simulate", {
          method: "POST",
          body: JSON.stringify({
            examLevel,
            candidateGradeLevel: grade,
            examDurationMinutes: duration,
          }),
        });
        if (active) setResult(res);
      } catch {
        if (active) setResult(null);
      } finally {
        if (active) setBusy(false);
      }
    }, 160);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [examLevel, grade, duration]);

  const badgeCls =
    result?.outcome === "ELIGIBLE"
      ? "status-success"
      : result?.outcome === "REJECTED"
        ? "status-danger"
        : "status-warning";

  return (
    <section id="policy" className="saas-card scroll-mt-24 p-6 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2.5 text-lg font-bold sm:text-xl">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--color-success-bg)] text-[var(--color-brand-primary)]">
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          </span>
          <span>{t("নীতিমালা সিমুলেটর", "Policy Simulator")}</span>
        </h2>
        <span className="status-badge status-success text-[10px]">Live API</span>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <label className="text-xs font-semibold">
          {t("পরীক্ষার স্তর", "Exam level")}
          <select
            value={examLevel}
            onChange={(e) => setExamLevel(e.target.value as typeof examLevel)}
            className="input-field mt-1 min-h-10 text-xs"
          >
            <option value="JSC">JSC</option>
            <option value="SSC">SSC</option>
            <option value="HSC">HSC</option>
            <option value="UNIVERSITY">UNIVERSITY</option>
          </select>
        </label>
        <label className="text-xs font-semibold">
          {t("শ্রুতিলেখকের শ্রেণি", "Scribe class")} — Class {grade}
          <input
            type="range"
            min={5}
            max={12}
            value={grade}
            onChange={(e) => setGrade(Number(e.target.value))}
            className="mt-2.5 w-full"
          />
        </label>
        <label className="text-xs font-semibold">
          {t("পরীক্ষার সময়", "Duration")} — {duration} min
          <input
            type="range"
            min={30}
            max={240}
            step={15}
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
            className="mt-2.5 w-full"
          />
        </label>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-4 text-center">
        <div>
          <div className="text-[10px] font-semibold uppercase text-[var(--color-text-muted)]">{t("ফলাফল", "Outcome")}</div>
          <div className="mt-1">
            {busy || !result ? (
              <span className="text-xs text-[var(--color-text-muted)]">…</span>
            ) : (
              <span className={`status-badge ${badgeCls} text-[10px]`}>{result.outcome}</span>
            )}
          </div>
        </div>
        <div>
          <div className="text-[10px] font-semibold uppercase text-[var(--color-text-muted)]">{t("অতিরিক্ত সময়", "Extra Time")}</div>
          <div className="mt-1 text-lg font-bold text-[var(--color-brand-primary)]">
            {result ? `+${result.extraTimeMinutes}m` : "—"}
          </div>
        </div>
        <div>
          <div className="text-[10px] font-semibold uppercase text-[var(--color-text-muted)]">{t("মোট সময়", "Total")}</div>
          <div className="mt-1 text-lg font-bold">
            {result ? `${duration + result.extraTimeMinutes}m` : "—"}
          </div>
        </div>
      </div>

      {result && (
        <p className="mt-3 text-xs leading-relaxed text-[var(--color-text-secondary)]">
          {lang === "bn" ? result.explanationBn : result.explanationEn}
        </p>
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. LIVE EXAM NOTICES BOARD (DB-backed + Admin modal CRUD + Read aloud)     */
/* -------------------------------------------------------------------------- */
export function LiveNoticeBoard() {
  const { lang, user } = useApp();
  const { pushToast } = useToast();
  const isBn = lang === "bn";
  const isAdmin = user?.role === "ADMIN";
  const t = (bn: string, en: string) => (isBn ? bn : en);

  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [query, setQuery] = useState("");
  const [levelFilter, setLevelFilter] = useState("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<{ id?: string; title: string; body: string; examLevel: string; published: boolean }>({
    title: "", body: "", examLevel: "ALL", published: true,
  });
  const modalTrap = useFocusTrap<HTMLDivElement>(modalOpen, () => setModalOpen(false));

  const load = useCallback(async () => {
    try {
      const list = await apiRequest<NoticeItem[]>(isAdmin ? "/api/v1/admin/notices" : "/api/v1/public/notices");
      setNotices(Array.isArray(list) ? list : []);
    } catch {
      setNotices([]);
    }
  }, [isAdmin]);

  useEffect(() => {
    void load();
  }, [load]);

  const speak = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      pushToast(t("এই ব্রাউজারে ভয়েস নেই।", "Speech unavailable in this browser."), "warning");
      return;
    }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = isBn ? "bn-BD" : "en-US";
    window.speechSynthesis.speak(u);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = form.id ? `/api/v1/admin/notices/${form.id}` : "/api/v1/admin/notices";
      await apiRequest(url, {
        method: form.id ? "PATCH" : "POST",
        body: JSON.stringify({
          title: form.title,
          body: form.body,
          examLevel: form.examLevel,
          published: form.published,
        }),
      });
      pushToast(form.id ? "Notice updated." : "Notice published.", "success");
      setModalOpen(false);
      await load();
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : "Could not save notice.", "error");
    } finally {
      setSaving(false);
    }
  };

  const filtered = notices.filter((n) => {
    const q = query.trim().toLowerCase();
    const okQ = !q || n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q);
    const okL = levelFilter === "ALL" || n.examLevel === levelFilter;
    return okQ && okL;
  });

  return (
    <section id="notice" className="saas-card scroll-mt-24 space-y-4 p-6 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--color-success-bg)] text-[var(--color-brand-primary)]">
            <ClipboardList className="h-4 w-4" aria-hidden="true" />
          </span>
          <h2 className="text-lg font-bold sm:text-xl">{t("পরীক্ষার নোটিশ ও পাঠক", "Exam Notices & Reader")}</h2>
          <span className="status-badge status-success text-[10px]">Live DB</span>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setForm({ title: "", body: "", examLevel: "ALL", published: true });
              setModalOpen(true);
            }}
            className="btn-primary px-3.5 py-2 text-xs"
          >
            <Plus className="h-3.5 w-3.5" /> {t("নতুন নোটিশ", "Add Notice")}
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[var(--color-text-muted)]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("নোটিশ খুঁজুন...", "Search notices...")}
            className="input-field min-h-9 pl-8 text-xs"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {["ALL", "SSC", "HSC", "JSC", "UNIVERSITY"].map((lv) => (
            <button
              key={lv}
              type="button"
              onClick={() => setLevelFilter(lv)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                levelFilter === lv
                  ? "bg-[var(--color-brand-primary)] text-[var(--color-brand-primary-text)]"
                  : "border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-text-secondary)]"
              }`}
            >
              {lv}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[var(--color-border-strong)] p-6 text-center text-xs text-[var(--color-text-muted)]">
          {t("কোনো নোটিশ পাওয়া যায়নি।", "No matching notices.")}
        </p>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((n) => (
            <article key={n.id} className="flex flex-col justify-between rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="status-badge status-success text-[10px]">{n.examLevel}</span>
                  {isAdmin && (
                    <span className={`status-badge text-[10px] ${n.published ? "status-success" : "status-warning"}`}>
                      {n.published ? "Published" : "Draft"}
                    </span>
                  )}
                </div>
                <h3 className="mt-2.5 text-sm font-bold">{n.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--color-text-secondary)]">{n.body}</p>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-[var(--color-border)] pt-3">
                <button
                  type="button"
                  onClick={() => speak(`${n.title}. ${n.body}`)}
                  className="btn-secondary px-2.5 py-1 text-[11px]"
                >
                  <Volume2 className="h-3.5 w-3.5" /> {t("শুনুন", "Read")}
                </button>
                {isAdmin && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setForm({ id: n.id, title: n.title, body: n.body, examLevel: n.examLevel, published: n.published });
                        setModalOpen(true);
                      }}
                      className="btn-secondary px-2.5 py-1 text-[11px]"
                    >
                      <Edit3 className="h-3 w-3" /> {t("এডিট", "Edit")}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await apiRequest(`/api/v1/admin/notices/${n.id}`, {
                            method: "PATCH",
                            body: JSON.stringify({ published: !n.published }),
                          });
                          pushToast(n.published ? "Moved to draft." : "Published.", "success");
                          await load();
                        } catch (err) {
                          pushToast(err instanceof ApiClientError ? err.message : "Update failed.", "error");
                        }
                      }}
                      className="btn-secondary px-2.5 py-1 text-[11px]"
                    >
                      {n.published ? t("লুকান", "Hide") : t("প্রকাশ", "Publish")}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await apiRequest(`/api/v1/admin/notices/${n.id}`, { method: "DELETE" });
                          pushToast("Notice deleted.", "warning");
                          await load();
                        } catch (err) {
                          pushToast(err instanceof ApiClientError ? err.message : "Delete failed.", "error");
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] px-2.5 py-1 text-[11px] font-semibold text-[var(--color-danger)]"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div ref={modalTrap} tabIndex={-1} className="saas-card w-full max-w-lg p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-3">
              <h3 className="text-base font-bold">{form.id ? t("নোটিশ সম্পাদনা", "Edit Notice") : t("নতুন নোটিশ", "Add Notice")}</h3>
              <button type="button" onClick={() => setModalOpen(false)} aria-label="Close" className="rounded-lg p-1 text-[var(--color-text-muted)] hover:bg-[var(--color-bg-elevated)]">
                <XCircle className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="mt-4 space-y-3.5 text-xs font-semibold">
              <label className="block">
                {t("শিরোনাম", "Title")}
                <input required minLength={3} maxLength={180} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-field mt-1" />
              </label>
              <label className="block">
                {t("বিস্তারিত", "Body")}
                <textarea required minLength={5} maxLength={2000} rows={4} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} className="input-field mt-1" />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  {t("স্তর", "Exam Level")}
                  <select value={form.examLevel} onChange={(e) => setForm({ ...form, examLevel: e.target.value })} className="input-field mt-1">
                    {["ALL", "SSC", "HSC", "JSC", "UNIVERSITY"].map((lv) => <option key={lv} value={lv}>{lv}</option>)}
                  </select>
                </label>
                <label className="mt-5 inline-flex items-center gap-2">
                  <input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} />
                  {t("প্রকাশিত", "Published")}
                </label>
              </div>
              <div className="flex justify-end gap-2 border-t border-[var(--color-border)] pt-3">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary px-4 py-2 text-xs">{t("বাতিল", "Cancel")}</button>
                <button type="submit" disabled={saving} className="btn-primary px-5 py-2 text-xs disabled:opacity-50">{saving ? "Saving…" : t("সংরক্ষণ", "Save")}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. LIVE CENTRE ACCESSIBILITY DIRECTORY (DB-backed + Admin modal CRUD)      */
/* -------------------------------------------------------------------------- */
export function LiveCentreDirectory() {
  const { lang, user } = useApp();
  const { pushToast } = useToast();
  const isBn = lang === "bn";
  const isAdmin = user?.role === "ADMIN";
  const t = (bn: string, en: string) => (isBn ? bn : en);

  const [centres, setCentres] = useState<CentreItem[]>([]);
  const [query, setQuery] = useState("");
  const [need, setNeed] = useState<"all" | "ramp" | "lift" | "quietRoom" | "largePrint">("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<{
    id?: string; name: string; area: string; seats: number;
    ramp: boolean; lift: boolean; quietRoom: boolean; largePrint: boolean;
  }>({
    name: "", area: "", seats: 24, ramp: true, lift: false, quietRoom: true, largePrint: true,
  });
  const modalTrap = useFocusTrap<HTMLDivElement>(modalOpen, () => setModalOpen(false));

  const load = useCallback(async () => {
    try {
      const list = await apiRequest<CentreItem[]>("/api/v1/public/centres");
      setCentres(Array.isArray(list) ? list : []);
    } catch {
      setCentres([]);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = form.id ? `/api/v1/admin/centres/${form.id}` : "/api/v1/admin/centres";
      await apiRequest(url, {
        method: form.id ? "PATCH" : "POST",
        body: JSON.stringify({
          name: form.name, area: form.area, seats: Number(form.seats) || 20,
          ramp: form.ramp, lift: form.lift, quietRoom: form.quietRoom, largePrint: form.largePrint,
        }),
      });
      pushToast(form.id ? "Centre updated." : "Centre added.", "success");
      setModalOpen(false);
      await load();
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : "Could not save centre.", "error");
    } finally {
      setSaving(false);
    }
  };

  const filtered = centres.filter((c) => {
    const q = query.trim().toLowerCase();
    const okQ = !q || c.name.toLowerCase().includes(q) || c.area.toLowerCase().includes(q);
    const okF = need === "all" || c[need];
    return okQ && okF;
  });

  return (
    <section id="centres" className="saas-card scroll-mt-24 space-y-4 p-6 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--color-success-bg)] text-[var(--color-brand-primary)]">
            <Building2 className="h-4 w-4" aria-hidden="true" />
          </span>
          <h2 className="text-lg font-bold sm:text-xl">{t("কেন্দ্রের সুবিধা", "Centre Access")}</h2>
          <span className="status-badge status-success text-[10px]">Live DB</span>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setForm({ name: "", area: "", seats: 24, ramp: true, lift: false, quietRoom: true, largePrint: true });
              setModalOpen(true);
            }}
            className="btn-primary px-3.5 py-2 text-xs"
          >
            <Plus className="h-3.5 w-3.5" /> {t("নতুন কেন্দ্র", "Add Centre")}
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[var(--color-text-muted)]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("কেন্দ্র বা এলাকা খুঁজুন...", "Search centre or area...")}
            className="input-field min-h-9 pl-8 text-xs"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {([
            ["all", t("সব", "All")],
            ["ramp", t("র‍্যাম্প", "Ramp")],
            ["lift", t("লিফট", "Lift")],
            ["quietRoom", t("নিরিবিলি কক্ষ", "Quiet room")],
            ["largePrint", t("বড় হরফ", "Large print")],
          ] as const).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setNeed(k)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                need === k
                  ? "bg-[var(--color-brand-primary)] text-[var(--color-brand-primary-text)]"
                  : "border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-text-secondary)]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[var(--color-border-strong)] p-6 text-center text-xs text-[var(--color-text-muted)]">
          {t("কোনো কেন্দ্র পাওয়া যায়নি।", "No matching centres.")}
        </p>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((c) => (
            <div key={c.id} className="flex flex-col justify-between rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-4">
              <div>
                <h3 className="text-sm font-bold">{c.name}</h3>
                <p className="mt-0.5 text-[11px] text-[var(--color-text-muted)]">{c.area} • {c.seats} {t("আসন", "seats")}</p>
                <div className="mt-3 flex flex-wrap gap-1.5 text-[10px] font-semibold">
                  {([
                    ["r", t("র‍্যাম্প", "Ramp"), c.ramp],
                    ["l", t("লিফট", "Lift"), c.lift],
                    ["q", t("নিরিবিলি কক্ষ", "Quiet room"), c.quietRoom],
                    ["p", t("বড় হরফ", "Large print"), c.largePrint],
                  ] as const).map(([key, label, ok]) => (
                    <span key={key} className={`status-badge ${ok ? "status-success" : "border-[var(--color-border)] text-[var(--color-text-muted)] opacity-60"}`}>
                      {ok ? "✓" : "—"} {label}
                    </span>
                  ))}
                </div>
              </div>
              {isAdmin && (
                <div className="mt-4 flex flex-wrap gap-1.5 border-t border-[var(--color-border)] pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      setForm({
                        id: c.id, name: c.name, area: c.area, seats: c.seats,
                        ramp: c.ramp, lift: c.lift, quietRoom: c.quietRoom, largePrint: c.largePrint,
                      });
                      setModalOpen(true);
                    }}
                    className="btn-secondary px-2.5 py-1 text-[11px]"
                  >
                    <Edit3 className="h-3 w-3" /> {t("এডিট", "Edit")}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await apiRequest(`/api/v1/admin/centres/${c.id}`, { method: "DELETE" });
                        pushToast("Centre deleted.", "warning");
                        await load();
                      } catch (err) {
                        pushToast(err instanceof ApiClientError ? err.message : "Delete failed.", "error");
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] px-2.5 py-1 text-[11px] font-semibold text-[var(--color-danger)]"
                  >
                    <Trash2 className="h-3 w-3" /> {t("মুছুন", "Delete")}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div ref={modalTrap} tabIndex={-1} className="saas-card w-full max-w-lg p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-3">
              <h3 className="text-base font-bold">{form.id ? t("কেন্দ্র সম্পাদনা", "Edit Centre") : t("নতুন কেন্দ্র", "Add Centre")}</h3>
              <button type="button" onClick={() => setModalOpen(false)} aria-label="Close" className="rounded-lg p-1 text-[var(--color-text-muted)] hover:bg-[var(--color-bg-elevated)]">
                <XCircle className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="mt-4 space-y-3.5 text-xs font-semibold">
              <label className="block">
                {t("কেন্দ্রের নাম", "Centre Name")}
                <input required minLength={2} maxLength={160} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field mt-1" />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  {t("এলাকা", "Area")}
                  <input required minLength={2} maxLength={120} value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} className="input-field mt-1" />
                </label>
                <label className="block">
                  {t("আসন সংখ্যা", "Accessible Seats")}
                  <input type="number" min={1} max={5000} value={form.seats} onChange={(e) => setForm({ ...form, seats: Number(e.target.value) })} className="input-field mt-1" />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <label className="inline-flex items-center gap-2"><input type="checkbox" checked={form.ramp} onChange={(e) => setForm({ ...form, ramp: e.target.checked })} /> {t("র‍্যাম্প", "Ramp")}</label>
                <label className="inline-flex items-center gap-2"><input type="checkbox" checked={form.lift} onChange={(e) => setForm({ ...form, lift: e.target.checked })} /> {t("লিফট", "Lift")}</label>
                <label className="inline-flex items-center gap-2"><input type="checkbox" checked={form.quietRoom} onChange={(e) => setForm({ ...form, quietRoom: e.target.checked })} /> {t("নিরিবিলি কক্ষ", "Quiet room")}</label>
                <label className="inline-flex items-center gap-2"><input type="checkbox" checked={form.largePrint} onChange={(e) => setForm({ ...form, largePrint: e.target.checked })} /> {t("বড় হরফ", "Large print")}</label>
              </div>
              <div className="flex justify-end gap-2 border-t border-[var(--color-border)] pt-3">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary px-4 py-2 text-xs">{t("বাতিল", "Cancel")}</button>
                <button type="submit" disabled={saving} className="btn-primary px-5 py-2 text-xs disabled:opacity-50">{saving ? "Saving…" : t("সংরক্ষণ", "Save")}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
