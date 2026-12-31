"use client";

import { FormEvent, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { CheckCircle2, Lock, ShieldAlert } from "lucide-react";
import { apiRequest, ApiClientError } from "@/shared/lib/api";
import { useApp } from "@/shared/components/AppContext";
import { useToast } from "@/components/ToastProvider";

interface SosSummary {
  active: boolean;
  summary: string;
  examLevel: string;
  locationArea: string;
  preferredLanguage: string;
  expiresAt: string;
  spotsLogged: number;
  privacyGuarantee: string;
}

export default function PublicSosPage() {
  const { lang } = useApp();
  const { pushToast } = useToast();
  const isBn = lang === "bn";
  const t = (bn: string, en: string) => (isBn ? bn : en);
  const params = useParams<{ token: string }>();
  const [info, setInfo] = useState<SosSummary | null>(null);
  const [form, setForm] = useState({ fullName: "", gradeLevel: 8, institution: "" });
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!params?.token) return;
    apiRequest<SosSummary>(`/api/v1/sos/${params.token}`)
      .then(setInfo)
      .catch((e) => setError(e instanceof ApiClientError ? e.message : isBn ? "SOS লিংকটি ভুল বা মেয়াদ শেষ।" : "SOS link is invalid or expired."));
  }, [params?.token, isBn]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const name = form.fullName.trim();
    const inst = form.institution.trim();
    if (name.length < 2 || name.length > 100) {
      const msg = t("নাম ২ থেকে ১০০ অক্ষরের মধ্যে লিখুন।", "Name must be between 2 and 100 characters.");
      setError(msg);
      pushToast(msg, "warning");
      return;
    }
    if (!Number.isInteger(form.gradeLevel) || form.gradeLevel < 1 || form.gradeLevel > 16) {
      const msg = t("শ্রেণি ১ থেকে ১৬-এর মধ্যে হতে হবে।", "Grade must be between 1 and 16.");
      setError(msg);
      pushToast(msg, "warning");
      return;
    }
    if (inst.length < 2 || inst.length > 160) {
      const msg = t("প্রতিষ্ঠানের নাম ২ থেকে ১৬০ অক্ষরের মধ্যে লিখুন।", "Institution must be between 2 and 160 characters.");
      setError(msg);
      pushToast(msg, "warning");
      return;
    }
    try {
      const res = await apiRequest<{
        message?: string;
        simulatedNotice?: string;
        interestId?: string;
        status?: string;
        syntheticDemo?: boolean;
      }>(`/api/v1/sos/${params.token}/interest`, {
        method: "POST",
        body: JSON.stringify({ fullName: name, gradeLevel: form.gradeLevel, institution: inst }),
      });
      const parts = [
        res.message ?? t("আগ্রহ জমা হয়েছে।", "Interest submitted."),
        res.status ? `${t("অবস্থা", "Status")}: ${res.status}` : "",
        res.syntheticDemo ? t("[সিন্থেটিক ডেমো — আসল বার্তা পাঠানো হয়নি]", "[Synthetic demo — no real message was sent]") : "",
        res.simulatedNotice ?? "",
      ].filter(Boolean);
      setSubmitted(parts.join(" — "));
      pushToast(t("আগ্রহ সফলভাবে জমা হয়েছে!", "Volunteer interest submitted!"), "success");
    } catch (err) {
      const msg = err instanceof ApiClientError ? err.message : t("জমা দেওয়া যায়নি", "Submission failed");
      setError(msg);
      pushToast(msg, "error");
    }
  };

  return (
    <div className="mx-auto max-w-xl py-8">
      <div className="glass-card p-6 sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full bg-[var(--color-warning-bg)] px-3 py-1 text-xs font-semibold text-[var(--color-warning)]">
          <ShieldAlert className="h-4 w-4" /> {t("জরুরি শ্রুতিলিপিকার SOS (গোপনীয়তা-নিরাপদ)", "Emergency Scribe SOS (Privacy-Safe)")}
        </div>
        <h1 className="mt-3 text-2xl font-bold">{t("স্বেচ্ছাসেবক শ্রুতিলিপিকারের আগ্রহ", "Volunteer Scribe Interest")}</h1>

        {error && <div role="alert" className="mt-4 rounded-xl border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] p-3 text-sm text-[var(--color-danger)]">{error}</div>}

        {info && (
          <>
            <div className="mt-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-4 text-sm">
              <p className="font-semibold text-[var(--color-text-primary)]">{info.summary}</p>
              <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-success)]">
                <Lock className="h-3.5 w-3.5" /> {info.privacyGuarantee}
              </p>
            </div>

            {submitted ? (
              <div role="status" className="mt-5 rounded-xl border border-[var(--color-success-border)] bg-[var(--color-success-bg)] p-4 text-sm text-[var(--color-success)]">
                <CheckCircle2 className="mb-1 h-5 w-5" />
                {submitted}
              </div>
            ) : (
              <form onSubmit={submit} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="sos-name" className="mb-1 block text-sm font-semibold">{t("আপনার নাম", "Your Name")}</label>
                  <input id="sos-name" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="input-field" placeholder="Synthetic Demo Volunteer" />
                </div>
                <div>
                  <label htmlFor="sos-grade" className="mb-1 block text-sm font-semibold">{t("বর্তমান শ্রেণি", "Current Class / Grade")}</label>
                  <input id="sos-grade" type="number" min={1} max={16} required value={form.gradeLevel} onChange={(e) => setForm({ ...form, gradeLevel: Number(e.target.value) })} className="input-field" />
                </div>
                <div>
                  <label htmlFor="sos-inst" className="mb-1 block text-sm font-semibold">{t("স্কুল / প্রতিষ্ঠান", "School / Institution")}</label>
                  <input id="sos-inst" required value={form.institution} onChange={(e) => setForm({ ...form, institution: e.target.value })} className="input-field" placeholder="Model High School (Demo)" />
                </div>
                <button type="submit" className="btn-primary w-full">{t("যাচাইয়ের জন্য আগ্রহ জমা দিন", "Submit Interest for Verification")}</button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}
