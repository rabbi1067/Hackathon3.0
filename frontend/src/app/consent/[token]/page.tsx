"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { CheckCircle2, ShieldCheck, XCircle } from "lucide-react";
import { apiRequest, ApiClientError } from "@/shared/lib/api";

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
  const params = useParams<{ token: string }>();
  const [info, setInfo] = useState<ConsentInfo | null>(null);
  const [note, setNote] = useState("Acknowledged as guardian (demo safeguarding record)");
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!params?.token) return;
    apiRequest<ConsentInfo>(`/api/v1/guardian-consents/token/${params.token}`)
      .then(setInfo)
      .catch((e) => setError(e instanceof ApiClientError ? e.message : "Consent link invalid or expired."));
  }, [params?.token]);

  const decide = async (approved: boolean) => {
    setError(null);
    try {
      const res = await apiRequest<{ status: string }>(`/api/v1/guardian-consents/token/${params.token}`, {
        method: "POST",
        body: JSON.stringify({ approved, signatureNote: note }),
      });
      setDone(`Consent status updated to: ${res.status}`);
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Failed to submit decision");
    }
  };

  return (
    <div className="mx-auto max-w-xl py-8">
      <div className="glass-card p-6 sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full bg-violet-500/15 px-3 py-1 text-xs font-semibold text-violet-300">
          <ShieldCheck className="h-4 w-4" /> Platform Safeguarding Acknowledgement
        </div>
        <h1 className="mt-3 text-2xl font-bold">Guardian Consent Verification</h1>

        {error && <div role="alert" className="mt-4 rounded-xl border border-red-400/40 bg-red-500/10 p-3 text-sm text-red-200">{error}</div>}
        {info && (
          <>
            <div className="mt-4 space-y-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-4 text-sm">
              <div><strong>Guardian:</strong> {info.guardianName}</div>
              <div><strong>Exam:</strong> {info.examName}</div>
              <div><strong>Centre:</strong> {info.centreName}</div>
              <div><strong>Named Adult Supervisor:</strong> {info.chaperoneName}</div>
              <p className="pt-1 text-xs text-amber-300">{info.simulatedNotice}</p>
            </div>

            {done ? (
              <div role="status" className="mt-5 rounded-xl border border-emerald-400/40 bg-emerald-500/10 p-4 text-sm text-emerald-200">
                {done}
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                <div>
                  <label htmlFor="consent-note" className="mb-1 block text-xs font-semibold">Acknowledgement Note</label>
                  <input id="consent-note" value={note} onChange={(e) => setNote(e.target.value)} className="input-field" />
                </div>
                <div className="flex gap-3">
                  <button type="button" onClick={() => void decide(true)} className="btn-primary flex-1">
                    <CheckCircle2 className="h-4 w-4" /> Approve Consent
                  </button>
                  <button type="button" onClick={() => void decide(false)} className="btn-secondary flex-1 border-red-400/40 text-red-300">
                    <XCircle className="h-4 w-4" /> Decline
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
