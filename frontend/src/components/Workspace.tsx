"use client";
import {useState,useEffect,ReactNode} from "react";
import {LayoutDashboard,Users,ClipboardList,MessageSquare,CalendarClock,ShieldCheck,History,Home} from "lucide-react";
import {useApp} from "@/shared/components/AppContext";
import Link from "next/link";

export function Workspace({children}:{children:ReactNode}){
  const {user,lang}=useApp();
  const [current,set]=useState("overview");
  useEffect(()=>{
    const sync=()=>set(location.hash.slice(1)||"overview");
    sync(); window.addEventListener("hashchange",sync);
    return ()=>window.removeEventListener("hashchange",sync);
  },[]);
  if(!user) return null;
  const t=(bn:string,en:string)=>lang==="bn"?bn:en;
  const student=user.role==="EXAMINEE",scribe=user.role==="SCRIBE";
  const links=[
    {id:"overview",Icon:LayoutDashboard,title:t("সারসংক্ষেপ","Overview")},
    ...(student?[{id:"matches",Icon:Users,title:t("শ্রুতিলেখক","Scribes")},{id:"readiness",Icon:ClipboardList,title:t("প্রস্তুতি","Readiness")}]:
    scribe?[{id:"assignments",Icon:ClipboardList,title:t("দায়িত্ব","Assignments")},{id:"availability",Icon:CalendarClock,title:t("সময়সূচি","Availability")}]:
    [{id:"reviews",Icon:ClipboardList,title:t("আবেদন","Requests")},{id:"history",Icon:History,title:t("কার্যক্রম","Activity")}]),
    ...(user.role==="ADMIN"||user.role==="SUPER_ADMIN"?[{id:"roster",Icon:ShieldCheck,title:t("যাচাই","Verification")}]:[]),
    {id:"reports",Icon:MessageSquare,title:t("মতামত","Feedback")}
  ];
  const [note,say]=[current==="missing"?t("আগে একটি আবেদন খুলুন।","Open a request first."):"",set];
  return <div className="workspace" id="overview">
    <aside className="rail no-print">
      <div className="identity"><strong>{user.fullName.split("(")[0]}</strong><small>{student?t("পরীক্ষার্থী","Student"):scribe?t("শ্রুতিলেখক","Scribe"):user.role==="SUPER_ADMIN"?t("সুপার অ্যাডমিন","Super Admin"):user.role==="ADMIN"?t("অ্যাডমিন","Admin"):t("কর্তৃপক্ষ","Authority")}</small></div>
      <nav aria-label={t("ড্যাশবোর্ড","Dashboard")}>{links.map(({id,Icon,title})=><a key={id} href={"#"+id} aria-current={current===id?"location":undefined} onClick={e=>{
        const target=document.getElementById(id);
        if(!target){e.preventDefault();say("missing");return}
        if(target instanceof HTMLDetailsElement)target.open=true;
        set(id);
      }}><Icon size={19}/>{title}</a>)}
      <Link href="/"><Home size={19}/>{t("হোম","Home")}</Link></nav>
      <p role="status">{note}</p>
    </aside>
    <div className="work-body">{children}</div>
  </div>
}