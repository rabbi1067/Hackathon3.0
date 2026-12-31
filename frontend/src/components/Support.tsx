"use client";

import { useCallback,useEffect,useState } from "react";
import { useApp } from "@/shared/components/AppContext";
import { apiRequest } from "@/shared/lib/api";

type Report={id:string;category:string;description:string;status:string};
type Member={id:string;name:string;institution:string;active:boolean;verified:boolean};
type Schedule={from:string|null;until:string|null};
const localTime=(value:string|null)=>value?new Date(Date.parse(value)+21600000).toISOString().slice(0,16):"";

export function Support(){
  const {lang,user}=useApp();
  const t=(a:string,b:string)=>lang==="bn"?a:b;
  const admin=user?.role==="ADMIN", scribe=user?.role==="SCRIBE";
  const [reports,setReports]=useState<Report[]>([]);
  const [members,setMembers]=useState<Member[]>([]);
  const [from,start]=useState(""),[until,end]=useState("");
  const [description,describe]=useState("");
  const [category,select]=useState("FEEDBACK");
  const [notice,notify]=useState("");
  const [busy,setBusy]=useState(false);
  const load=useCallback(async()=>{
    // Each section loads independently so one failing endpoint cannot
    // blank the others.
    const jobs: Promise<unknown>[] = [
      apiRequest<Report[]>("/api/v1/reports").then(setReports),
    ];
    if(admin) jobs.push(apiRequest<Member[]>("/api/v1/admin/scribes").then(setMembers));
    if(scribe) jobs.push(apiRequest<Schedule>("/api/v1/scribe/availability").then(window=>{
      start(localTime(window.from)); end(localTime(window.until));
    }));
    const results=await Promise.allSettled(jobs);
    const failed=results.find(r=>r.status==="rejected") as PromiseRejectedResult|undefined;
    if(failed) notify(failed.reason instanceof Error?failed.reason.message:(lang==="bn"?"কিছু তথ্য লোড হয়নি":"Some data could not load"));
  },[admin,scribe,lang]);
  useEffect(()=>{void load().catch(e=>notify(e.message))},[user?.id,load]);
  async function save(path:string,body:unknown){
    setBusy(true);notify("");
    try {
      await apiRequest("/api/v1/"+path,{method:"POST",body:JSON.stringify(body)});
      if(path==="reports") describe("");
      await load(); notify(t("সংরক্ষিত হয়েছে","Saved"));
    }catch(e){notify(e instanceof Error?e.message:"Retry")}
    finally{setBusy(false)}
  }
  return <section className="space-y-4 no-print">
    {scribe&&<details open id="availability" className="glass-card p-5">
      <summary className="text-lg font-semibold">{t("সময় নির্ধারণ (ঢাকা)","Availability (Dhaka)")}</summary>
      <p className="my-3">{t("নতুন পরীক্ষার পুরো সময় এই সীমার মধ্যে থাকতে হবে।","New exams must fit entirely within this window.")}</p>
      <form className="flex flex-wrap items-end gap-4" onSubmit={e=>{e.preventDefault();void save("scribe/availability",{from:from+":00+06:00",until:until+":00+06:00"})}}>
        <label>{t("শুরু","From")}<input className="input-field" type="datetime-local" required value={from} onChange={e=>start(e.target.value)}/></label>
        <label>{t("শেষ","Until")}<input className="input-field" type="datetime-local" required value={until} onChange={e=>end(e.target.value)}/></label>
        <button disabled={busy} className="btn-primary">{t("সংরক্ষণ","Save")}</button>
        <button type="button" disabled={busy} className="btn-secondary" onClick={()=>save("scribe/availability",{from:null,until:null})}>{t("সময়সীমা সরান","Clear window")}</button>
      </form>
    </details>}
    {admin&&<details open id="roster" className="glass-card p-5">
      <summary className="font-semibold">{t("শ্রুতিলেখক যাচাই ও তালিকা","Scribe verification and roster")}</summary>
      {members.length===0&&<p className="py-3 text-sm text-[var(--color-text-muted)]">{t("তালিকায় এখনো কোনো শ্রুতিলিপিকার নেই।","No scribes on the roster yet.")}</p>}
      {members.map(m=>{
        const update=(active:boolean,verified:boolean)=>save("admin/scribes/"+m.id,{active,verified});
        return <div key={m.id} className="flex flex-wrap items-center gap-3 border-b border-[var(--color-border)] py-3">
          <div className="grow">{m.name}<br/>{m.institution}</div>
          <button className="btn-secondary" disabled={busy} onClick={()=>update(m.active,!m.verified)}>{m.verified?t("যাচাই প্রত্যাহার","Revoke verification"):t("যাচাই করুন","Verify")}</button>
          <button className="btn-secondary" disabled={busy} onClick={()=>update(!m.active,m.verified)}>{m.active?t("তালিকা থেকে বিরত রাখুন","Pause matching"):t("আবার চালু করুন","Resume matching")}</button>
        </div>
      })}
    </details>}
    <details open id="reports" className="glass-card p-5">
      <summary className="text-lg font-semibold">{t("মতামত ও অভিযোগ","Feedback and reports")} ({reports.filter(r=>r.status==="OPEN").length})</summary>
      <form className="my-4 grid gap-3" onSubmit={e=>{e.preventDefault();void save("reports",{category,description})}}>
        <label>{t("ধরন","Category")}<select value={category} onChange={e=>select(e.target.value)} className="input-field">
          <option value="ACCESS">{t("ব্যবহারে বাধা / অ্যাক্সেসিবিলিটি","Accessibility / Accommodation")}</option>
          <option value="SCRIBE_SUPPORT">{t("শ্রুতিলেখকের সহায়তা ও গতি","Scribe support & pacing")}</option>
          <option value="ATTENDANCE">{t("উপস্থিতি / দেরি","Scribe attendance / late arrival")}</option>
          <option value="SAFETY">{t("নিরাপত্তা ও আচরণ","Safety & conduct")}</option>
          <option value="FEEDBACK">{t("সাধারণ মতামত","General feedback")}</option>
        </select></label>
        <label>{t("বিস্তারিত লিখুন। ব্যক্তিগত তথ্য দেবেন না।","Describe the issue without personal information.")}
          <textarea className="input-field" required maxLength={1200} value={description} onChange={e=>describe(e.target.value)}/>
        </label>
        <button className="btn-primary justify-self-start" disabled={busy||!description.trim()}>{t("জমা দিন","Submit")}</button>
      </form>
      {reports.length===0&&<p className="border-t border-[var(--color-border)] py-3 text-sm text-[var(--color-text-muted)]">{t("এখনো কোনো মতামত বা অভিযোগ নেই।","No feedback or reports yet.")}</p>}
      {reports.map(r=><article key={r.id} className="border-t border-[var(--color-border)] py-3">
        <strong>{r.category} · {r.status==="OPEN"?t("খোলা আছে","Open"):r.status==="RESOLVED"?t("সমাধান হয়েছে","Resolved"):r.status}</strong><p>{r.description}</p>
        {admin&&r.status==="OPEN"&&<button className="btn-secondary" disabled={busy} onClick={()=>save("admin/reports/"+r.id+"/resolve",{})}>{t("সমাধান হয়েছে","Mark resolved")}</button>}
      </article>)}
    </details>
    <div role="status">{notice}</div>
  </section>
}
