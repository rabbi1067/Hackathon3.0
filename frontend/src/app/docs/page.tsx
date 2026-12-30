"use client";

import { BookOpen, Cpu, KeyRound, Lock, Scale, ShieldAlert } from "lucide-react";

export default function DocsPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-8 py-4">
      <div>
        <span className="text-xs font-semibold uppercase tracking-wider text-teal-300">
          SEU CS SPARK 2026 Preliminary Round • /docs
        </span>
        <h1 className="mt-1 text-3xl font-bold sm:text-4xl">ShrutiSathi Technical Documentation</h1>
        <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
          Domain B — UN SDG 10: Reduced Inequalities • Selected Target: <strong>10.2</strong>
        </p>
      </div>

      {/* Demo Credentials */}
      <section className="glass-card p-6">
        <h2 className="flex items-center gap-2 text-xl font-bold">
          <KeyRound className="h-5 w-5 text-amber-300" /> Pre-Created Demo Credentials (Instant Access)
        </h2>
        <p className="mt-1 text-xs text-[var(--color-text-muted)]">
          Synthetic demo accounts only. No personal sign-up, email verification, or OTP required.
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--color-border)] text-xs uppercase text-[var(--color-text-muted)]">
                <th className="py-2 pr-4">Role</th>
                <th className="py-2 pr-4">Email</th>
                <th className="py-2 pr-4">Password</th>
                <th className="py-2">Portal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              <tr><td className="py-2.5 pr-4 font-semibold">EXAMINEE</td><td className="py-2.5 pr-4"><code>examinee@shrutisathi.demo</code></td><td className="py-2.5 pr-4"><code>DemoPass@2026</code></td><td className="py-2.5">/examinee</td></tr>
              <tr><td className="py-2.5 pr-4 font-semibold">SCRIBE (Class 8)</td><td className="py-2.5 pr-4"><code>scribe@shrutisathi.demo</code></td><td className="py-2.5 pr-4"><code>DemoPass@2026</code></td><td className="py-2.5">/scribe</td></tr>
              <tr><td className="py-2.5 pr-4 font-semibold">AUTHORITY</td><td className="py-2.5 pr-4"><code>authority@shrutisathi.demo</code></td><td className="py-2.5 pr-4"><code>DemoPass@2026</code></td><td className="py-2.5">/authority</td></tr>
              <tr><td className="py-2.5 pr-4 font-semibold">ADMIN</td><td className="py-2.5 pr-4"><code>admin@shrutisathi.demo</code></td><td className="py-2.5 pr-4"><code>DemoPass@2026</code></td><td className="py-2.5">/authority</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Architecture */}
      <section className="glass-card grid gap-6 p-6 md:grid-cols-2">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <Cpu className="h-5 w-5 text-teal-300" /> System Architecture
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-[var(--color-text-secondary)]">
            <li><strong>Frontend:</strong> Next.js 15 App Router, React 19, TypeScript, Tailwind CSS v4, Lucide icons.</li>
            <li><strong>Backend:</strong> Java 21 LTS, Spring Boot 3.4.5 (Modular Monolith), Spring Security, Spring Data JPA, OpenAPI/Swagger.</li>
            <li><strong>Database:</strong> PostgreSQL (Supabase prod via Flyway <code>V1__init.sql</code>) + H2 PostgreSQL-mode for zero-setup localhost demo.</li>
            <li><strong>SOLID Design:</strong> Strategy Pattern (<code>ScribeEligibilityRule</code>), SRP services, Constructor DI.</li>
            <li><strong>OpenAPI UI:</strong> <code>http://localhost:8080/swagger-ui.html</code> (local backend).</li>
          </ul>
        </div>
        <div>
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <Lock className="h-5 w-5 text-cyan-300" /> Security Controls
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-[var(--color-text-secondary)]">
            <li>HttpOnly server-side session cookie; no tokens in <code>localStorage</code>.</li>
            <li>Next.js same-origin <code>/api/v1/*</code> rewrite proxy eliminates cross-origin cookie issues.</li>
            <li>BCrypt (cost 12) password hashing &amp; session ID regeneration on login.</li>
            <li>In-memory sliding-window rate limiter (auth, SOS, default endpoints).</li>
            <li>BOLA/IDOR ownership checks, optimistic locking (<code>@Version</code>), opaque SHA-256 hashed SOS &amp; consent tokens.</li>
          </ul>
        </div>
      </section>

      {/* Policy & Disclosures */}
      <section className="glass-card space-y-4 p-6">
        <h2 className="flex items-center gap-2 text-xl font-bold">
          <Scale className="h-5 w-5 text-emerald-300" /> Policy Implementation &amp; Disclosures
        </h2>
        <p className="text-sm text-[var(--color-text-secondary)]">
          Primary reference: <a className="underline text-teal-300" href="https://dhakaeducationboard.gov.bd/data/20251222104111802906.pdf" target="_blank" rel="noreferrer">Bangladesh Policy on Scribe Services for Public and Class Examinations — 2025 (PDF)</a>.
          SSC annex row is configured as max <strong>Class 8</strong>; extra time is <strong>15 min/hour</strong> (proportional under 1 hour, minimum 10 minutes).
          Unmapped exam levels return <code>NEEDS_AUTHORITY_REVIEW</code>.
        </p>

        <h3 className="flex items-center gap-2 text-base font-bold text-amber-300">
          <ShieldAlert className="h-4 w-4" /> AI &amp; Third-Party Tool Disclosure
        </h3>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-[var(--color-text-secondary)]">
          <li><strong>Generative AI Assistance:</strong> AI coding &amp; research assistants (Antigravity / Gemini) were used to accelerate scaffolding, documentation, and editorial illustrations; the team owns architecture choices, review, verification, and submission.</li>
          <li><strong>Open-Source Frameworks:</strong> Next.js, React, Tailwind CSS, Lucide React, Spring Boot, Spring Security, Spring Data JPA, Flyway, PostgreSQL, H2, SpringDoc OpenAPI.</li>
          <li><strong>Simulated Features (Explicitly Labeled):</strong> SMS/OTP delivery for guardian consent &amp; SOS alerts, exam centre email notices, and all user/exam/scribe records are <strong>synthetic/simulated</strong> for hackathon judging.</li>
        </ul>

        <h3 className="flex items-center gap-2 text-base font-bold">
          <BookOpen className="h-4 w-4 text-sky-300" /> Known Limitations
        </h3>
        <ul className="list-disc space-y-1 pl-5 text-sm text-[var(--color-text-secondary)]">
          <li>In-memory rate limiter is single-instance (Redis recommended when scaling horizontally).</li>
          <li>7-day readiness tracker is an internal target, not a legal compliance certificate.</li>
          <li>Generated Bangla application letter is a printable draft, not an official approval certificate.</li>
          <li>Future ecosystem modules (DressAble AI, MedAssist, MoveAble, etc.) are roadmap-only and not implemented in this MVP.</li>
        </ul>
      </section>
    </div>
  );
}
