"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BookOpen, Check, Copy, KeyRound, Lock, Server, ShieldCheck } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { useToast } from "@/components/ToastProvider";
import { apiRequest } from "@/shared/lib/api";
import { useApp } from "@/shared/components/AppContext";

type DocTab = "overview" | "accounts" | "api" | "policy" | "disclosures";

const ACCOUNTS = [
  { role: "ADMIN", label: "Super Admin", email: "admin@shrutisathi.demo", access: "Full system, users, requests, all activity logs" },
  { role: "AUTHORITY", label: "Exam Authority", email: "authority@shrutisathi.demo", access: "Reviews, decisions, own activity logs" },
  { role: "EXAMINEE", label: "Student / Examinee", email: "examinee@shrutisathi.demo", access: "Exam requests, scribe search, checklist, SOS" },
  { role: "SCRIBE", label: "Primary Scribe (Class 8)", email: "scribe@shrutisathi.demo", access: "Accept/decline invitations" },
  { role: "SCRIBE", label: "Backup Scribe (Class 8)", email: "scribe2@shrutisathi.demo", access: "Backup promotion demo" },
  { role: "SCRIBE", label: "Ineligible Sample (Class 9)", email: "scribe3@shrutisathi.demo", access: "SSC policy rejection demo" },
];

const ENDPOINTS = [
  ["POST", "/api/v1/auth/login", "Session login (HttpOnly cookie, blocked check)"],
  ["GET", "/api/v1/authority/dashboard", "Queue summary + RBAC-scoped audit logs"],
  ["POST", "/api/v1/authority/matches/{id}/decision", "Approve / reject match with reason"],
  ["GET", "/api/v1/admin/users", "Admin-only user directory"],
  ["PATCH", "/api/v1/admin/users/{id}/block", "Block / unblock user account"],
  ["GET", "/api/v1/admin/activity-logs", "Admin-only full system audit trail"],
  ["GET", "/api/v1/examination-requests/{id}/eligible-scribes", "Policy-aware scribe ranking"],
  ["POST", "/api/v1/matches/{id}/withdraw", "Atomic withdrawal & backup promotion"],
  ["POST", "/api/v1/admin/guardian-consents/{matchId}/simulated-sms-link", "Admin-only simulated guardian SMS (demo); examinees/scribes get status only, never the link"],
  ["GET", "/api/v1/admin/sos-volunteer-interests", "Admin SOS volunteer interests (synthetic demo)"],
  ["GET", "/api/v1/public/stories", "Published illustrative success stories for homepage (3 + See more)"],
  ["GET/POST/PATCH/DELETE", "/api/v1/admin/stories", "Admin-only CRUD & publish/hide controls for homepage success stories"],
  ["GET", "/api/v1/public/assistant/status", "Help Assistant mode status (GEMINI vs LOCAL_FAQ)"],
  ["POST", "/api/v1/public/assistant", "Help Assistant (optional server-side Gemini API; deterministic LOCAL_FAQ fallback)"],
  ["POST", "/api/v1/examination-requests/{id}/practice", "Confirm practice meeting (examinee, primary accepted + consent cleared)"],
  ["GET", "/api/v1/examination-requests/{id}/readiness", "Readiness tasks (also embedded in request detail used by UI)"],
  ["GET/POST", "/api/v1/reports", "Feedback & safety reports (submit in UI; admin resolves)"],
  ["GET/POST", "/api/v1/scribe/availability", "Scribe availability window (Support page)"],
  ["GET/POST", "/api/v1/admin/scribes", "Admin scribe roster: verify / pause matching (Support page)"],
  ["GET", "/actuator/health", "Public service health probe"],
];

export default function DocsPage() {
  const { lang } = useApp();
  const isBn = lang === "bn";
  const { pushToast } = useToast();
  const [tab, setTab] = useState<DocTab>("overview");
  const [copied, setCopied] = useState<string | null>(null);
  const [stats, setStats] = useState<{ demoRequestsTracked: number; demoScribesAvailable: number; approved: number }>();

  useEffect(() => {
    apiRequest<NonNullable<typeof stats>>("/api/v1/public/overview")
      .then(setStats)
      .catch(() => setStats(undefined));
  }, []);

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
      pushToast(`Copied: ${text}`, "success");
      setTimeout(() => setCopied(null), 1500);
    } catch {
      pushToast("Copy failed", "error");
    }
  };

  return (
    <DashboardShell title={isBn ? "ডকুমেন্টেশন" : "Documentation"} subtitle="Domain B · UN SDG 10 · Target 10.2">
      <div className="space-y-5">
        {/* Clean Tabs */}
        <div role="tablist" className="flex flex-wrap gap-1.5 border-b border-[var(--color-border)] pb-3">
          {([
            { id: "overview", label: "Overview", icon: BookOpen },
            { id: "accounts", label: "Demo Accounts", icon: KeyRound },
            { id: "api", label: "API & Stack", icon: Server },
            { id: "policy", label: "Policy & Security", icon: Lock },
            { id: "disclosures", label: "Disclosures", icon: ShieldCheck },
          ] as const).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                role="tab"
                type="button"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  tab === t.id
                    ? "bg-[var(--color-brand-primary)] text-[var(--color-brand-primary-text)]"
                    : "border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:border-[var(--color-brand-primary)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* OVERVIEW */}
        {tab === "overview" && (
          <div className="space-y-5">
            <div className="grid grid-cols-3 gap-4">
              <div className="saas-card p-5">
                <div className="text-xs font-semibold uppercase text-[var(--color-text-muted)]">Demo Requests</div>
                <div className="mt-2 text-3xl font-bold">{stats?.demoRequestsTracked ?? "—"}</div>
              </div>
              <div className="saas-card p-5">
                <div className="text-xs font-semibold uppercase text-[var(--color-text-muted)]">Scribe Pool</div>
                <div className="mt-2 text-3xl font-bold text-[var(--color-brand-primary)]">{stats?.demoScribesAvailable ?? "—"}</div>
              </div>
              <div className="saas-card p-5">
                <div className="text-xs font-semibold uppercase text-[var(--color-text-muted)]">Approved</div>
                <div className="mt-2 text-3xl font-bold text-[var(--color-success)]">{stats?.approved ?? "—"}</div>
              </div>
            </div>

            <section className="saas-card space-y-3 p-6">
              <h2 className="text-base font-bold">Setup</h2>
              <ol className="list-decimal space-y-1.5 pl-5 text-xs text-[var(--color-text-secondary)]">
                <li>Backend: <code>cd backend</code>, set <code>JAVA_HOME</code> to a JDK 21, then <code>mvn spring-boot:run -Dspring-boot.run.profiles=local</code> (API on port 8080, local H2 database).</li>
                <li>Set BACKEND_INTERNAL_URL before building. For local API checks use <code>python backend/smoke.py 8080</code> on a fresh synthetic instance. Use Admin to generate the simulated guardian SMS link.</li>
                <li>Compose requires POSTGRES_PASSWORD. Set APP_DEMO_MODE=true only for a separate judging database. Use secure cookies on HTTPS.</li>
                <li>Frontend: <code>cd frontend</code>, <code>npm ci</code>, then <code>npm run dev</code> (app on port 3000). The frontend proxies <code>/api/v1/*</code> to the backend.</li>
                <li>Sign in with a demo account from the Demo Accounts tab. All data is synthetic; use fictional data only.</li>
              </ol>
            </section>

            <section className="saas-card space-y-3 p-6">
              <h2 className="text-base font-bold">Core Workflow</h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  ["1. Request", "Examinee creates exam request"],
                  ["2. Policy Match", "Rule engine filters eligible scribes"],
                  ["3. Consent & Review", "Safeguarding + Authority decision"],
                  ["4. Backup & Audit", "Atomic promotion + audit trail"],
                ].map(([h, d]) => (
                  <div key={h} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-4">
                    <div className="text-sm font-bold">{h}</div>
                    <div className="mt-1 text-xs text-[var(--color-text-muted)]">{d}</div>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                <Link href="/login" className="btn-primary text-xs">Open Demo Login</Link>
                <Link href="/authority" className="btn-secondary text-xs">Open Admin Console</Link>
              </div>
            </section>
          </div>
        )}

        {/* DEMO ACCOUNTS */}
        {tab === "accounts" && (
          <div className="space-y-4">
            <div className="saas-card flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="text-sm">
                <span className="text-[var(--color-text-muted)]">Shared Demo Password: </span>
                <code className="rounded bg-[var(--color-bg-elevated)] px-2 py-0.5 font-mono font-bold">DemoPass@2026</code>
              </div>
              <button type="button" onClick={() => void copy("DemoPass@2026")} className="btn-secondary px-3 py-1.5 text-xs">
                {copied === "DemoPass@2026" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                Copy Password
              </button>
            </div>
            <div className="saas-card overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead className="border-b border-[var(--color-border)] bg-[var(--color-bg-elevated)] text-[11px] uppercase text-[var(--color-text-muted)]">
                  <tr>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Access</th>
                    <th className="px-4 py-3 text-right">Copy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {ACCOUNTS.map((a) => (
                    <tr key={a.email} className="hover:bg-[var(--color-surface-hover)]">
                      <td className="px-4 py-3">
                        <span className="status-badge status-success text-[10px]">{a.role}</span>
                        <div className="mt-1 font-semibold">{a.label}</div>
                      </td>
                      <td className="px-4 py-3 font-mono text-[var(--color-text-primary)]">{a.email}</td>
                      <td className="px-4 py-3 text-[var(--color-text-secondary)]">{a.access}</td>
                      <td className="px-4 py-3 text-right">
                        <button type="button" onClick={() => void copy(a.email)} className="btn-secondary px-2.5 py-1 text-[11px]">
                          {copied === a.email ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* API & STACK */}
        {tab === "api" && (
          <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="saas-card p-5">
                <h2 className="text-sm font-bold">Frontend</h2>
                <p className="mt-1 text-xs text-[var(--color-text-secondary)]">Next.js 15, React 19, TypeScript, Tailwind CSS v4, Lucide Icons, qrcode. Fonts: Inter + Noto Sans Bengali (Google Fonts via next/font). Same-origin `/api/v1/*` proxy rewrite.</p>
              </div>
              <div className="saas-card p-5">
                <h2 className="text-sm font-bold">Backend</h2>
                <p className="mt-1 text-xs text-[var(--color-text-secondary)]">Java 21 LTS, Spring Boot 3.4.5, Spring Security, Spring Data JPA, Validation, Actuator, Flyway, PostgreSQL / H2, springdoc OpenAPI 2.8.6.</p>
              </div>
            </div>
            <div className="saas-card overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead className="border-b border-[var(--color-border)] bg-[var(--color-bg-elevated)] text-[11px] uppercase text-[var(--color-text-muted)]">
                  <tr>
                    <th className="px-4 py-3">Method</th>
                    <th className="px-4 py-3">Endpoint</th>
                    <th className="px-4 py-3">Purpose</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {ENDPOINTS.map(([m, p, d]) => (
                    <tr key={p}>
                      <td className="px-4 py-2.5"><span className="status-badge status-success font-mono text-[10px]">{m}</span></td>
                      <td className="px-4 py-2.5 font-mono text-[var(--color-text-primary)]">{p}</td>
                      <td className="px-4 py-2.5 text-[var(--color-text-secondary)]">{d}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* POLICY & SECURITY */}
        {tab === "policy" && (
          <div className="grid gap-4 md:grid-cols-2">
            <section className="saas-card space-y-2 p-5 text-xs">
              <h2 className="text-sm font-bold">2025 Demo Policy Engine</h2>
              <ul className="list-disc space-y-1.5 pl-4 text-[var(--color-text-secondary)]">
                <li>Level-specific rules (`SSC` → max `CLASS_8`). Never assumes `grade - 1`.</li>
                <li>Extra time: `15 min / hour`, minimum `10 min` (`180m → 45m`, `30m → 10m`).</li>
                <li>Max 2 distinct scribes (Primary + Backup) with conflict prevention.</li>
              </ul>
            </section>
            <section className="saas-card space-y-2 p-5 text-xs">
              <h2 className="text-sm font-bold">Security Controls</h2>
              <ul className="list-disc space-y-1.5 pl-4 text-[var(--color-text-secondary)]">
                <li>Server-side RBAC + ownership checks (BOLA/IDOR protection).</li>
                <li>Activity logs scoped strictly: `ADMIN` sees all; others see own only.</li>
                <li>Blocked accounts denied login (`403`); members cannot edit their own email. Admins can update non-seeded accounts.</li>
                <li>Public `/sos/[token]` leaks zero PII.</li>
              </ul>
            </section>
          </div>
        )}

        {/* DISCLOSURES */}
        {tab === "disclosures" && (
          <section className="saas-card space-y-3 p-6 text-xs leading-relaxed text-[var(--color-text-secondary)]">
            <h2 className="text-sm font-bold text-[var(--color-text-primary)]">AI, Libraries &amp; Synthetic Data</h2>
            <p>Register with fictional data. New accounts can edit profiles. Seeded accounts are shared and protected. Profile review is manual. Signed passes use approved request data and expire at the end of the exam. Production signing requires configured Ed25519 keys. The example on the features page is unsigned.</p>
            <p>All accounts, exam requests, SMS/OTP notices, and centre alerts in this build are synthetic demo data. Printed Bengali applications carry a draft watermark and are not official approvals.</p>
            <p><strong>Team work:</strong> problem definition, policy interpretation, product decisions, review, testing and submission are the registered team&apos;s responsibility. <strong>Tool contributions:</strong> Antigravity / Gemini assisted with scaffolding, documentation drafts and initial artwork; OpenAI Codex assisted with implementation, tests and documentation; OpenAI ImageGen created the illustration at <code>frontend/public/brand/exam.webp</code>; Muse (Meta) assisted with implementation, testing and documentation; Claude assisted with code review and a frontend/docs honesty-hardening pass. <strong>Optional runtime AI API:</strong> <code>HelpAssistantController</code> (<code>POST /api/v1/public/assistant</code>) can call Google Gemini (<code>gemini-2.5-flash</code>) server-side when <code>AI_PROVIDER_ENABLED=true</code> and <code>GEMINI_API_KEY</code> are set in backend env vars; otherwise it falls back honestly to a deterministic <code>LOCAL_FAQ</code> responder. Matching, eligibility and authority decisions are deterministic backend Java rules reviewed by humans — no AI model decides eligibility or approval. Voice intake and read-aloud use the browser Web Speech API (user confirms).</p>
            <p><strong>Libraries &amp; assets:</strong> frontend Next.js 15, React 19, TypeScript, Tailwind CSS v4, Lucide React and qrcode; backend Java 21, Spring Boot 3.4.5 (Web, Security, Data JPA, Validation, Actuator), Flyway, PostgreSQL/H2 and springdoc OpenAPI 2.8.6. Fonts are Inter and Noto Sans Bengali from Google Fonts via next/font. The only bundled image is <code>/brand/exam.webp</code>; icons are Lucide. Full lists: <code>docs/AI_DISCLOSURE.md</code> and <code>docs/ASSET_SOURCES.md</code> in the repository.</p>
            <h2 className="text-sm font-bold text-[var(--color-text-primary)]">Feature status — what is real, simulated, or prototype</h2>
            <ul className="list-disc space-y-1.5 pl-4">
              <li><strong>Working in UI + API:</strong> role dashboards (examinee / scribe / authority / admin), exam request create with real date-time, language and accommodations, scribe nomination, accept/withdraw with backup promotion, authority approve/reject, readiness checklist with practice confirmation, guardian consent status (admin-only simulated SMS, labelled demo), zero-PII SOS link, printable Bangla draft, profile/settings, support reports, scribe availability, admin scribe roster (verify/pause), DB-backed admin-managed homepage success stories (`See more`), audit activity log.</li>
              <li><strong>Simulated (labelled in UI):</strong> guardian SMS/consent notices (admin-only, labelled &quot;Simulated guardian SMS (demo)&quot; — examinees and scribes never see the consent link) and centre notification are simulated messages — no real SMS or email is sent. SOS volunteer interest returns a simulated notice. All accounts and exam data are synthetic demo data.</li>
              <li><strong>Prototype / demo only (labelled):</strong> the /features page (compatibility, counterfactual, panic shield, QR pass, certificate, voice intake, coordination chat, pacing, accommodation bundle, policy simulator, supply–demand analytics, notice reader, centre profiles) runs on synthetic in-browser data unless a section says otherwise. Chat does not message a real person; the notice reader never uploads or stores the image and does no OCR.</li>
              <li><strong>API-only:</strong> readiness list endpoint (the UI reads the same tasks embedded in request detail); health probe.</li>
              <li><strong>Limitations:</strong> alias registration has no verified identity or password recovery; guardian links do not independently authenticate guardians; simulated notifications do not guarantee a replacement scribe; printed letters are drafts, not official approvals; a school must validate the configured policy rules before real use.</li>
              <li><strong>Not claimed:</strong> this build is designed towards WCAG 2.2 AA (লক্ষ্য করে বানানো) — it is not WCAG certified and no accessibility badge is claimed. AI never decides eligibility or approval.</li>
            </ul>
            <p>Source repository: <a href="https://github.com/rabbi1067/Hackathon3.0" className="font-semibold text-[var(--color-brand-primary)] underline">github.com/rabbi1067/Hackathon3.0</a></p>
          </section>
        )}
      </div>
    </DashboardShell>
  );
}
