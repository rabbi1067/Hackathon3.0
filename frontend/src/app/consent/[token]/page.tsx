"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { CheckCircle2, ShieldCheck, XCircle } from "lucide-react";
import { apiRequest, ApiClientError } from "@/shared/lib/api";
import { useApp } from "@/shared/components/AppContext";

interface ConsentInfo {
  status: string;
  guardianName: string;
  examName: string;
  centreName: string;
  chaperoneName: string;
  expiresAt: string;
  simulatedNotice: string;
}

export default function GuardianConsentPage() {
  const { lang } = useApp();
  const isBn = lang === "bn";
  const t = (bn: string, en: string) => (isBn ? bn : en);
  const params = useParams<{ token: string }>();
  const [info, setInfo] = useState<ConsentInfo | null>(null);
  const [note, setNote] = useState("Acknowledged as guardian (demo safeguarding record)");
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!params?.token) return;
    apiRequest<ConsentInfo>(`/api/v1/guardian-consents/token/${params.token}`)
      .then(setInfo)
      .catch((e) => setError(e instanceof ApiClientError ? e.message : isBn ? "সম্মতির লিংকটি ভুল বা মেয়াদ শেষ।" : "Consent link invalid or expired."));
  }, [params?.token, isBn]);

  const decide = async (approved: boolean) => {
    setError(null);
    try {
      const res = await apiRequest<{ status: string }>(`/api/v1/guardian-consents/token/${params.token}`, {
        method: "POST",
        body: JSON.stringify({ approved, signatureNote: note }),
      });
      setDone(t(`সম্মতির অবস্থা আপডেট হয়েছে: ${res.status}`, `Consent status updated to: ${res.status}`));
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : t("সিদ্ধান্ত পাঠানো যায়নি", "Failed to submit decision"));
    }
  };

  return (
    <div className="mx-auto max-w-xl py-8">
      <div className="glass-card p-6 sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full bg-[var(--color-success-bg)] px-3 py-1 text-xs font-semibold text-[var(--color-success)]">
          <ShieldCheck className="h-4 w-4" /> {t("প্ল্যাটফর্ম সেফগার্ডিং স্বীকৃতি", "Platform Safeguarding Acknowledgement")}
        </div>
        <h1 className="mt-3 text-2xl font-bold">{t("অভিভাবকের সম্মতি যাচাই", "Guardian Consent Verification")}</h1>

        {error && <div role="alert" className="mt-4 rounded-xl border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] p-3 text-sm text-[var(--color-danger)]">{error}</div>}
        {info && (
          <>
            <div className="mt-4 space-y-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-4 text-sm">
              <div><strong>{t("অভিভাবক:", "Guardian:")}</strong> {info.guardianName}</div>
              <div><strong>{t("পরীক্ষা:", "Exam:")}</strong> {info.examName}</div>
              <div><strong>{t("কেন্দ্র:", "Centre:")}</strong> {info.centreName}</div>
              <div><strong>{t("নামযুক্ত প্রাপ্তবয়স্ক তত্ত্বাবধায়ক:", "Named Adult Supervisor:")}</strong> {info.chaperoneName}</div>
              <p className="pt-1 text-xs font-semibold text-[var(--color-warning)]">{info.simulatedNotice}</p>
            </div>

            {done ? (
              <div role="status" className="mt-5 rounded-xl border border-[var(--color-success-border)] bg-[var(--color-success-bg)] p-4 text-sm text-[var(--color-success)]">
                {done}
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                <div>
                  <label htmlFor="consent-note" className="mb-1 block text-xs font-semibold">{t("স্বীকৃতির নোট", "Acknowledgement Note")}</label>
                  <input id="consent-note" value={note} onChange={(e) => setNote(e.target.value)} className="input-field" />
                </div>
                <div className="flex gap-3">
                  <button type="button" onClick={() => void decide(true)} className="btn-primary flex-1">
                    <CheckCircle2 className="h-4 w-4" /> {t("সম্মতি অনুমোদন করুন", "Approve Consent")}
                  </button>
                  <button type="button" onClick={() => void decide(false)} className="btn-secondary flex-1 border-[var(--color-danger-border)] text-[var(--color-danger)]">
                    <XCircle className="h-4 w-4" /> {t("প্রত্যাখ্যান করুন", "Decline")}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
