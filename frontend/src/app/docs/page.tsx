"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {useApp} from "@/shared/components/AppContext";
import {apiRequest} from "@/shared/lib/api";

const accounts=[
  ["examinee","পরীক্ষার্থী","Student"],["scribe","শ্রুতিলেখক","Scribe"],["scribe2","বিকল্প শ্রুতিলেখক","Backup scribe"],
  ["scribe3","যোগ্যতা যাচাইয়ের নমুনা","Grade 9 scribe"],["authority","পরীক্ষা কর্তৃপক্ষ","Exam authority"],["admin","অ্যাডমিন","Administrator"]
];
export default function Docs(){
  const {lang}=useApp();
  const t=(a:string,b:string)=>lang==="bn"?a:b;
  const [stats,set]=useState<{demoRequestsTracked:number;demoScribesAvailable:number;approved:number}>();
  useEffect(()=>{apiRequest<NonNullable<typeof stats>>("/api/v1/public/overview").then(set).catch(()=>set(undefined))},[]);
  return <article className="guide">
    <p className="kicker">Domain B · SDG 10 · Target 10.2</p>
    <h1>{t("শ্রুতিসাথী ব্যবহারের নির্দেশিকা","Using ShrutiSathi")}</h1>
    <p>{t("দৃষ্টিপ্রতিবন্ধী ও লেখায় সহায়তা প্রয়োজন এমন পরীক্ষার্থীরা এখানে শ্রুতিলেখক বাছাই, সম্মতি ও অনুমোদনের কাজ করতে পারেন।","Students who need writing support can choose a scribe and track consent, approvals and replacements.")}</p>
    <div className="actions"><Link className="btn-primary" href="/login#roles">{t("ডেমো অ্যাকাউন্ট খুলুন","Explore demo accounts")}</Link>
      <Link className="btn-secondary" href="/#policy-simulator">{t("যোগ্যতা যাচাই","Check eligibility")}</Link></div>
    <h2>{t("কৃত্রিম ডেটার সারসংক্ষেপ","Synthetic activity")}</h2>
    {stats?<dl className="grid gap-3 sm:grid-cols-3">{[[t("আবেদন","Requests"),stats.demoRequestsTracked],[t("সক্রিয় শ্রুতিলেখক","Active profiles"),stats.demoScribesAvailable],[t("অনুমোদিত আবেদন","Approved requests"),stats.approved]].map(([label,n])=><div className="glass-card p-5" key={label}><dt>{label}</dt><dd className="text-3xl font-bold">{n}</dd></div>)}</dl>:<p>{t("পরিসংখ্যান পাওয়া যাচ্ছে না","Activity unavailable")}</p>}
    <h2>{t("মূল্যায়নের তথ্য","Evaluation guide")}</h2>
    <details><summary>{t("লগইন ও পাসওয়ার্ড","Accounts and password")}</summary>
      <p>{t("সব নমুনা অ্যাকাউন্টের পাসওয়ার্ড","Password for all sample accounts")} <code>DemoPass@2026</code></p>
      {accounts.map(([alias,bn,en])=><div className="flex flex-wrap justify-between gap-2 py-2" key={alias}><strong>{t(bn,en)}</strong><code>{alias}@shrutisathi.demo</code></div>)}
      <p>{t("অভিভাবক ব্যক্তিগত লিংক দিয়ে সিদ্ধান্ত দেন। আলাদা অ্যাকাউন্ট লাগে না।","Guardians use a private link without an account.")}</p>
    </details>
    <details><summary>{t("পরীক্ষা করার ধাপ","Try the workflow")}</summary>
      <ol className="list-decimal pl-6 space-y-3">
        <li>{t("পরীক্ষার্থী হিসেবে ভবিষ্যতের একটি SSC পরীক্ষা যোগ করুন।","As a student, create a future SSC exam.")}</li>
        <li>{t("অষ্টম শ্রেণির দুজনকে মূল ও বিকল্প হিসেবে নিন। দুই শ্রুতিলেখক নিজের অ্যাকাউন্ট থেকে আমন্ত্রণ গ্রহণ করবেন।","Nominate both grade 8 scribes. Accept each invitation in the corresponding account.")}</li>
        <li>{t("অভিভাবকের সম্মতির লিংক খুলে সিদ্ধান্ত দিন। কর্তৃপক্ষ হিসেবে কারণ লিখে অনুমোদন দিন।","Review guardian consent links. As authority, record a reason and approve each accepted assignment.")}</li>
        <li>{t("মূল শ্রুতিলেখক সরে গেলে বিকল্পের দায়িত্ব, প্রস্তুতি ও কেন্দ্রের বিজ্ঞপ্তি যাচাই করুন।","Withdraw the primary and verify backup promotion, readiness and centre notification status.")}</li>
      </ol>
    </details>
    <details><summary>{t("সীমাবদ্ধতা ও গোপনীয়তা","Limitations and privacy")}</summary>
      <p>{t("কাল্পনিক নাম ও তথ্য ব্যবহার করুন। নতুন অ্যাকাউন্টও পরীক্ষার জন্য। SMS, ইমেইল ও কেন্দ্রের বার্তা অনুকরণ করা হয়। ছাপানো আবেদনটি খসড়া।","Use fictitious data even when registering. SMS, email and centre notices are simulated. The printed application is a draft.")}</p>
      <p>{t("প্রাথমিক নিয়মগুলো শিক্ষাপ্রতিষ্ঠানের সঙ্গে মিলিয়ে নিন। সম্মতির লিংক কাউকে প্রকাশ করবেন না।","Verify rules with your institution. Keep consent links private.")} <a className="text-link" href="https://dhakaeducationboard.gov.bd/data/20251222104111802906.pdf">2025 policy reference</a></p>
    </details>
    <details><summary>{t("সেটআপ ও পরীক্ষা","Setup and tests")}</summary>
      <p>Java 21, Maven, Node 22, Python 3. Run each server from its own folder in a separate terminal.</p>
      <pre>backend → mvn test spring-boot:run -Dspring-boot.run.profiles=local{"\n"}frontend → npm ci &amp;&amp; npm run dev{"\n"}project root → python backend/smoke.py 8080</pre>
      <p>Local H2 resets on restart. Set BACKEND_INTERNAL_URL before starting or building Next.js. For PostgreSQL use docker compose up --build with a fresh test database. See <a className="text-link" href="https://github.com/rabbi1067/Hackathon3.0">README and source</a>.</p>
    </details>
    <details><summary>{t("ব্যবহৃত প্রযুক্তি ও AI সহায়তা","Tools, assets and AI disclosure")}</summary>
      <p>Next.js, React, Tailwind, TypeScript, Lucide, Zod, Java, Spring Boot, Security, JPA, Flyway, H2, PostgreSQL and springdoc. Dependency versions are in package-lock.json and pom.xml. Manrope and Noto Sans Bengali via Google Fonts. Browser speech depends on installed voices.</p>
      <p>Antigravity and Gemini assisted with initial scaffolding, documentation and early artwork. OpenAI Codex assisted with UI, registration, matching, consent, reporting, tests and documentation. OpenAI ImageGen created the campus illustration, converted with Sharp. No external student dataset. Matching uses configured rules and scores. People decide approvals.</p>
    </details>
  </article>
}