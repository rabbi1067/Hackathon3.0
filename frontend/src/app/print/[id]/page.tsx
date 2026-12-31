"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Printer } from "lucide-react";
import { apiRequest } from "@/shared/lib/api";

interface PreviewDto {
  disclaimer: string;
  policyVersion: string;
  policySourceUrl: string;
  examineeName: string;
  totalAllowedMinutes: number;
  generatedAt: string;
  request: {
    examLevel: string;
    examName: string;
    subject: string;
    examStartsAt: string;
    durationMinutes: number;
    extraTimeMinutes: number;
    centreName: string;
    locationArea: string;
    preferredLanguage: string;
    requiredAccommodations: string;
    status: string;
  };
  nominations: Array<{
    slotType: string;
    scribeName: string;
    status: string;
    authorityDecision: string;
    chaperoneName: string;
  }>;
}

export default function PrintApplicationPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [data, setData] = useState<PreviewDto | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!params?.id) return;
    apiRequest<PreviewDto>(`/api/v1/examination-requests/${params.id}/application-preview`)
      .then(setData)
      .catch(() => setError("Please sign in as the examinee or authority to preview this draft."));
  }, [params?.id]);

  if (error) {
    return (
      <div className="saas-card mx-auto my-12 max-w-xl p-8 text-center text-sm">
        <p className="text-[var(--color-danger)]">{error}</p>
        <Link href="/login" className="btn-primary mt-4 inline-flex text-xs">Sign in</Link>
      </div>
    );
  }
  if (!data) return <div className="py-12 text-center text-sm">Loading printable Bangla draft...</div>;

  return (
    <div className="mx-auto max-w-3xl space-y-4 px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => router.back()}
            className="btn-secondary px-3 py-1.5 text-xs"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Dashboard
          </button>
          <span className="status-badge status-warning text-[11px]">
            DRAFT ONLY — Not official approval
          </span>
        </div>
        <button type="button" onClick={() => window.print()} className="btn-primary text-xs">
          <Printer className="h-4 w-4" /> Print / Save PDF
        </button>
      </div>

      <article className="print-sheet rounded-2xl border border-slate-300 bg-white p-8 text-slate-900 shadow-xl">
        <div className="border-b-2 border-slate-800 pb-4 text-center">
          <h1 className="text-2xl font-bold">শ্রুতিলিপিকার ও অতিরিক্ত সময়ের খসড়া আবেদনপত্র</h1>
          <p className="mt-1 text-xs text-slate-600">
            ShrutiSathi Draft • পলিসি ভার্সন: {data.policyVersion} • (অফিসিয়াল অনুমোদন সনদ নয়)
          </p>
        </div>

        <div className="mt-6 space-y-3 text-sm leading-relaxed">
          <p><strong>বরাবর,</strong><br />কেন্দ্র সচিব / পরীক্ষা কর্তৃপক্ষ,<br />{data.request.centreName}, {data.request.locationArea}</p>
          <p><strong>বিষয়:</strong> {data.request.examName} ({data.request.subject}) পরীক্ষায় শ্রুতিলিপিকার ও অতিরিক্ত সময়ের আবেদন।</p>
          <p>মহোদয়,</p>
          <p>
            আমি নিম্নস্বাক্ষরকারী <strong>{data.examineeName}</strong>, আসন্ন <strong>{data.request.examName}</strong>-এ অংশগ্রহণ করতে ইচ্ছুক।
            বিদ্যমান নীতিমালা ({data.policyVersion}) অনুযায়ী আমার জন্য অনুমোদিত একজন যাচাইকৃত শ্রুতিলিপিকার এবং
            মোট <strong>{data.request.durationMinutes} মিনিটের</strong> পরীক্ষার জন্য প্রতি ঘণ্টায় ১৫ মিনিট হারে
            <strong> {data.request.extraTimeMinutes} মিনিট অতিরিক্ত সময়</strong> (মোট সময়: <strong>{data.totalAllowedMinutes} মিনিট</strong>) মঞ্জুর করার জন্য বিনীত অনুরোধ করছি।
          </p>
        </div>

        <div className="mt-6">
          <h2 className="text-base font-bold border-b border-slate-300 pb-1">মনোনীত শ্রুতিলিপিকারের তথ্য (সর্বোচ্চ ২ জন)</h2>
          <table className="mt-2 w-full border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 text-left">
                <th className="border border-slate-300 p-2">ধরন</th>
                <th className="border border-slate-300 p-2">নাম</th>
                <th className="border border-slate-300 p-2">স্ট্যাটাস</th>
                <th className="border border-slate-300 p-2">কর্তৃপক্ষের সিদ্ধান্ত</th>
                <th className="border border-slate-300 p-2">তত্ত্বাবধায়ক</th>
              </tr>
            </thead>
            <tbody>
              {data.nominations.map((n, i) => (
                <tr key={i}>
                  <td className="border border-slate-300 p-2 font-semibold">{n.slotType}</td>
                  <td className="border border-slate-300 p-2">{n.scribeName}</td>
                  <td className="border border-slate-300 p-2">{n.status}</td>
                  <td className="border border-slate-300 p-2">{n.authorityDecision}</td>
                  <td className="border border-slate-300 p-2">{n.chaperoneName}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-6 rounded-lg border border-amber-400 bg-amber-50 p-3 text-xs text-amber-900">
          <strong>ঘোষণা:</strong> {data.disclaimer}
        </div>
        <div className="mt-10 flex justify-between text-xs text-slate-600">
          <span>পরীক্ষার্থীর স্বাক্ষর: ________________</span>
          <span>কর্তৃপক্ষের যাচাই ও স্বাক্ষর: ________________</span>
        </div>
      </article>
    </div>
  );
}
