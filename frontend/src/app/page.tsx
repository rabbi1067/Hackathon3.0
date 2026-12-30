"use client";
import Link from "next/link";
import Image from "next/image";
import {useState} from "react";
import {ArrowRight,FilePenLine,UsersRound,ClipboardCheck,GraduationCap,ChevronDown} from "lucide-react";
import {useApp} from "@/shared/components/AppContext";
import {apiRequest} from "@/shared/lib/api";

type Result={outcome:string; extraTimeMinutes:number; explanationBn:string; explanationEn:string};
export default function HomePage(){
  const {lang,user}=useApp();
  const t=(bn:string,en:string)=>lang==="bn"?bn:en;
  const [result,setResult]=useState<Result|null>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState(false);
  const dashboard=user?.role==="SCRIBE"?"/scribe":user?.role==="EXAMINEE"?"/examinee":"/authority";
  const steps=[
    {Icon:FilePenLine,title:t("আবেদন করুন","Request support"),copy:t("বিষয়, সময় ও পরীক্ষাকেন্দ্র জানান।","Enter your subject, time and exam centre.")},
    {Icon:UsersRound,title:t("শ্রুতিলেখক বাছুন","Choose a scribe"),copy:t("যোগ্যতা দেখে মূল ও বিকল্প শ্রুতিলেখক বেছে নিন।","Compare eligible scribes and choose a backup.")},
    {Icon:ClipboardCheck,title:t("প্রস্তুতি শেষ করুন","Get ready"),copy:t("সম্মতি, অনুমোদন ও বাকি কাজ দেখুন।","Track consent, approval and remaining tasks.")}
  ];
  return <div className="home">
    <section className="cover">
      <div>
        <p className="kicker"><GraduationCap size={22}/>{t("পরীক্ষায় সহায়তা","Exam support")}</p>
        <h1>{t("আপনার কথা,","Your words,")}<br/><em>{t("সাথীর কলম।","a helping hand.")}</em></h1>
        <p className="intro">{t("পরীক্ষার জন্য উপযুক্ত শ্রুতিলেখক খুঁজুন। আবেদন, অনুমোদন আর জরুরি বিকল্পের ব্যবস্থা করুন এক জায়গায়।","Find a scribe for your exam. Manage your application, approvals and backup in one place.")}</p>
        <div className="actions">
          <Link className="btn-primary" href={user?dashboard:"/login"}>{user?t("ড্যাশবোর্ড খুলুন","My dashboard"):t("শ্রুতিলেখক খুঁজুন","Find a scribe")}<ArrowRight size={19}/></Link>
          {!user&&<Link href="/login?join=scribe" className="btn-secondary">{t("শ্রুতিলেখক হোন","Become a scribe")}</Link>}
        </div>
      </div>
      <Image priority unoptimized src="/brand/exam.webp" width={1536} height={1024} alt={t("পরীক্ষার্থী উত্তর বলছেন আর পাশের শ্রুতিলেখক লিখছেন","A student dictates her answer to a scribe")}/>
    </section>
    <section id="steps" className="walk">
      <h2>{t("কীভাবে কাজ করে","How it works")}</h2>
      <ol>{steps.map(({Icon,title,copy},i)=><li key={title}><Icon size={29}/><div><h3>{title}</h3><p>{copy}</p></div><span aria-hidden>0{i+1}</span></li>)}</ol>
    </section>
    <section id="policy-simulator" className="check">
      <div><h2>{t("যোগ্যতা যাচাই","Check eligibility")}</h2>
        <p>{t("শ্রুতিলেখকের শ্রেণি ও পরীক্ষার সময় দিয়ে প্রাথমিক ধারণা নিন। চূড়ান্ত সিদ্ধান্ত পরীক্ষা কর্তৃপক্ষের।","Preview grade rules and extra time. Your exam authority makes the final decision.")}</p></div>
      <form onChange={()=>{setResult(null);setError(false)}} onSubmit={async e=>{
        e.preventDefault();
        const data=new FormData(e.currentTarget);
        setBusy(true);setError(false);
        try{setResult(await apiRequest<Result>("/api/v1/policies/simulate",{method:"POST",body:JSON.stringify({
          examLevel:data.get("level"),candidateGradeLevel:Number(data.get("grade")),examDurationMinutes:Number(data.get("duration"))
        })}))}catch{setError(true)}finally{setBusy(false)}
      }}>
        <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-3">
          <label>{t("পরীক্ষা","Exam")}<select name="level" className="input-field"><option>SSC</option><option>HSC</option><option>JSC</option><option>UNIVERSITY</option></select></label>
          <label>{t("শ্রুতিলেখকের শ্রেণি","Scribe grade")}<input name="grade" type="number" min={1} max={16} defaultValue={8} required className="input-field"/></label>
          <label>{t("সময় (মিনিট)","Minutes")}<input name="duration" type="number" min={15} max={600} defaultValue={180} required className="input-field"/></label>
          <button className="btn-primary sm:col-span-3">{busy?"…":t("ফলাফল দেখুন","Check now")}</button>
        </fieldset>
        <div role="status">{error?t("আবার চেষ্টা করুন","Please try again"):result&&<p className="mt-4"><strong>{t(result.explanationBn,result.explanationEn)}</strong><br/>{t("অতিরিক্ত সময়","Extra time")} · {result.extraTimeMinutes} {t("মিনিট","min")}</p>}</div>
      </form>
    </section>
    <section id="help" className="questions"><h2>{t("সাধারণ প্রশ্ন","Common questions")}</h2>
      {[
        [t("কীভাবে শুরু করব?","How do I get started?"),t("লগইন করে নতুন আবেদন খুলুন। পরীক্ষার তারিখ, সময় ও কেন্দ্র নির্বাচন করুন।","Sign in, start a request and enter your exam details.")],
        [t("শ্রুতিলেখক সরে গেলে কী করব?","What if my scribe withdraws?"),t("আবেদনে বিকল্পের অবস্থা দেখুন। বিকল্প না থাকলে জরুরি লিংক তৈরি করে শেয়ার করুন।","Check your backup status. If needed, share an emergency link from your request.")],
        [t("অভিভাবক কীভাবে সম্মতি দেবেন?","How does guardian consent work?"),t("আবেদন থেকে সম্মতির লিংক তৈরি করে শুধু অভিভাবককে দিন। এই সংস্করণে SMS পাঠানো হয় না।","Share the private consent link only with the guardian. SMS is simulated.")],
        [t("লেখা বড় করব কীভাবে?","How can I enlarge the text?"),t("উপরের সহায়ক সেটিংস থেকে লেখার আকার ও লাইনের ফাঁক বাড়ান।","Open Accessibility in the header and adjust text size or line spacing.")]
      ].map(([q,a])=><details key={q}><summary>{q}<ChevronDown size={20}/></summary><p>{a}</p></details>)}
    </section>
  </div>
}
