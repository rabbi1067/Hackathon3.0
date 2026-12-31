"use client";
import Link from "next/link";
import NextImage from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect, useRef, useCallback } from "react";
import { Home as HomeIcon, LayoutDashboard, LogIn, Moon, Sun, Accessibility, LogOut, MessageSquareText, ShieldCheck, Sparkles, Square, Volume2 } from "lucide-react";
import { useApp } from "@/shared/components/AppContext";
import { openHelpAssistant } from "@/components/HelpAssistantWidget";
import { BrandLogo } from "@/components/BrandLogo";
import { useToast } from "@/components/ToastProvider";

export function Navbar() {
  const {theme,setTheme,lang,setLang,user,logout,fontScale,setFontScale}=useApp();
  const {pushToast}=useToast();
  const pathname=usePathname();
  const router=useRouter();
  const bn=lang==="bn";
  const t=(a:string,b:string)=>bn?a:b;
  const [panel,open]=useState("");
  const {reduceMotion:motion,setReduceMotion:reduce,lineSpacing:spacing,setLineSpacing:space}=useApp();
  const [activeNav,setActiveNav]=useState("home");
  const [message,setMessage]=useState("");
  const [autoRead,setAutoRead]=useState(false);
  const autoReadRef=useRef(false);
  const lastReadPath=useRef("");

  useEffect(()=>{
    const close=(e:KeyboardEvent)=>{if(e.key==="Escape") open("")};
    window.addEventListener("keydown",close);
    return ()=>window.removeEventListener("keydown",close);
  },[]);
  useEffect(()=>{
    if(pathname!=="/"){setActiveNav("");return;}
    const onScroll=()=>{
      const y=window.scrollY+140;
      const helpEl=document.getElementById("help");
      const simEl=document.getElementById("policy-simulator");
      const stepsEl=document.getElementById("steps");
      if(helpEl&&y>=helpEl.offsetTop) setActiveNav("help");
      else if(simEl&&y>=simEl.offsetTop) setActiveNav("eligibility");
      else if(stepsEl&&y>=stepsEl.offsetTop) setActiveNav("steps");
      else setActiveNav("home");
    };
    onScroll();
    window.addEventListener("scroll",onScroll,{passive:true});
    window.addEventListener("hashchange",onScroll);
    return ()=>{window.removeEventListener("scroll",onScroll);window.removeEventListener("hashchange",onScroll);};
  },[pathname]);

  const stopSpeech=useCallback((keepAutoRead=false)=>{
    if(typeof window!=="undefined"&&window.speechSynthesis){
      try{window.speechSynthesis.cancel();}catch{/* noop */}
    }
    if(!keepAutoRead){
      autoReadRef.current=false;
      setAutoRead(false);
      setMessage("");
    }
  },[]);

  const readPage=useCallback(()=>{
    if(typeof window==="undefined"||!window.speechSynthesis){
      setMessage(bn?"এই ব্রাউজারে ভয়েস নেই":"Speech unavailable");
      autoReadRef.current=false;
      setAutoRead(false);
      return;
    }
    const speech=window.speechSynthesis;
    try{speech.cancel();}catch{/* noop */}
    const mainEl=document.querySelector("main");
    const rawText=(mainEl?.innerText||document.body?.innerText||"").replace(/\s+/g," ").trim().slice(0,4000);
    if(!rawText){
      setMessage(bn?"পড়ার মতো লেখা পাওয়া যায়নি":"Nothing to read on this page");
      return;
    }
    const routeTitles:Record<string,{bn:string;en:string}>={
      "/":{bn:"হোম",en:"Home"},
      "/login":{bn:"সাইন ইন",en:"Sign in"},
      "/features":{bn:"টুলস",en:"Tools"},
      "/docs":{bn:"ডকুমেন্টেশন",en:"Documentation"},
      "/roadmap":{bn:"রোডম্যাপ",en:"Roadmap"},
      "/examinee":{bn:"পরীক্ষার্থী ড্যাশবোর্ড",en:"Examinee Dashboard"},
      "/scribe":{bn:"শ্রুতিলেখক পোর্টাল",en:"Scribe Portal"},
      "/authority":{bn:"কর্তৃপক্ষ ড্যাশবোর্ড",en:"Authority Dashboard"},
      "/profile":{bn:"প্রোফাইল",en:"Profile"},
      "/settings":{bn:"সেটিংস",en:"Settings"},
      "/support":{bn:"সহায়তা ও রিপোর্ট",en:"Support & Reports"},
    };
    const pathKey=window.location.pathname;
    const h1Text=mainEl?.querySelector("h1")?.textContent?.trim();
    const h2Text=mainEl?.querySelector("h2")?.textContent?.trim();
    const pageTitle=routeTitles[pathKey]?(bn?routeTitles[pathKey].bn:routeTitles[pathKey].en):(h1Text||h2Text||"");
    const subHeading=h1Text&&h1Text!==pageTitle?`${h1Text}. `:"";
    const prefix=pageTitle?(bn?`${pageTitle}। ${subHeading}`:`${pageTitle}. ${subHeading}`):"";
    const reading=new SpeechSynthesisUtterance(prefix+rawText);
    const targetLang=bn?"bn-BD":"en-US";
    reading.lang=targetLang;
    const voices=speech.getVoices();
    const match=voices.find(v=>v.lang.toLowerCase()===targetLang.toLowerCase())
      ||voices.find(v=>v.lang.toLowerCase().startsWith(bn?"bn":"en"));
    if(match) reading.voice=match;
    reading.onerror=(ev)=>{
      const err=ev?.error??"";
      if(err==="canceled"||err==="interrupted") return;
      setMessage(bn?"ডিভাইসের ভয়েস সেটিংস দেখুন":"Check device voice settings");
      autoReadRef.current=false;
      setAutoRead(false);
    };
    reading.onend=()=>{
      if(autoReadRef.current&&lastReadPath.current===window.location.pathname){
        autoReadRef.current=false;
        setAutoRead(false);
        setMessage("");
      }
    };
    lastReadPath.current=pathKey;
    setMessage(pageTitle?(bn?`পড়ছি: ${pageTitle.slice(0,32)}`:`Reading: ${pageTitle.slice(0,32)}`):(bn?"পড়ছি...":"Reading..."));
    speech.speak(reading);
  },[bn]);

  function speak(){
    if(autoReadRef.current){
      stopSpeech(false);
      return;
    }
    autoReadRef.current=true;
    setAutoRead(true);
    readPage();
  }

  // Auto-detect route changes while Read Aloud is active: cancel old page & read new page!
  useEffect(()=>{
    if(!autoReadRef.current) return;
    if(typeof window==="undefined"||!window.speechSynthesis) return;
    try{window.speechSynthesis.cancel();}catch{/* noop */}
    const timer=window.setTimeout(()=>{
      if(autoReadRef.current) readPage();
    },380);
    return ()=>window.clearTimeout(timer);
  },[pathname,bn,readPage]);

  useEffect(()=>()=>{stopSpeech(false);},[stopSpeech]);
  const dashboard=user?.role==="SCRIBE"?"/scribe":user?.role==="EXAMINEE"?"/examinee":"/authority";
  if(pathname.startsWith("/examinee")||pathname.startsWith("/scribe")||pathname.startsWith("/authority")||pathname.startsWith("/profile")||pathname.startsWith("/settings")||pathname.startsWith("/support")||pathname.startsWith("/docs")||(pathname.startsWith("/features")&&!!user)) return null;
  const navCls=(id:string)=>activeNav===id
    ? "relative text-[var(--color-brand-primary)] after:absolute after:-bottom-1.5 after:left-0 after:right-0 after:h-0.5 after:rounded-full after:bg-[var(--color-brand-primary)]"
    : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition";
  const links=<>
    <Link href="/" onClick={()=>setActiveNav("home")} aria-current={activeNav==="home"?"page":undefined} className={navCls("home")}>{t("হোম","Home")}</Link>
    <Link href="/#steps" onClick={()=>setActiveNav("steps")} className={navCls("steps")}>{t("কীভাবে কাজ করে","How it works")}</Link>
    <Link href="/#policy-simulator" onClick={()=>setActiveNav("eligibility")} className={navCls("eligibility")}>{t("যোগ্যতা যাচাই","Eligibility")}</Link>
    <Link href="/#help" onClick={()=>setActiveNav("help")} className={navCls("help")}>{t("সহায়তা","Help")}</Link>
    <Link href="/features" onClick={()=>setActiveNav("tools")} aria-current={pathname.startsWith("/features")?"page":undefined} className={pathname.startsWith("/features")||activeNav==="tools"?"relative text-[var(--color-brand-primary)] after:absolute after:-bottom-1.5 after:left-0 after:right-0 after:h-0.5 after:rounded-full after:bg-[var(--color-brand-primary)]":"text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition"}>{t("টুলস","Tools")}</Link>

  </>;
  return <>
  <header className="site-head no-print" onClick={e=>{if((e.target as Element).closest("a")) open("")}}>
    <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3.5 sm:px-6 sm:py-4">
      <Link href="/" className="wordmark flex items-center gap-2.5"><BrandLogo size={36}/><span>{t("শ্রুতিসাথী","ShrutiSathi")}</span></Link>
      <nav className="nav-links hidden lg:flex gap-6 font-semibold">{links}</nav>
      <div className="flex items-center gap-1 sm:gap-2">
        <button onClick={()=>setLang(bn?"en":"bn")} className="tool font-semibold">{bn?"EN":"বাং"}</button>
        <button className="tool" aria-label={theme==="dark"?t("দিন","Light"):t("রাত","Dark")} onClick={()=>setTheme(theme==="dark"?"light":"dark")}>{theme==="dark"?<Sun/>:<Moon/>}</button>
        <button className="tool hidden sm:inline-flex" aria-expanded={panel==="access"} aria-label={t("সহায়ক সেটিংস","Accessibility")} onClick={()=>open(panel==="access"?"":"access")}><Accessibility/></button>
        <Link href={user?dashboard:"/login"} className="btn-primary hidden sm:inline-flex">
          {user && (user.avatarUrl
            ? <NextImage unoptimized src={user.avatarUrl} alt="" width={24} height={24} className="h-6 w-6 rounded-full object-cover" />
            : <span aria-hidden="true" className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20 text-[11px] font-bold">{(user.fullName?.[0] ?? user.email?.[0] ?? "U").toUpperCase()}</span>)}
          {user?t("ড্যাশবোর্ড","Dashboard"):t("লগইন","Sign in")}
        </Link>
        {user&&<button className="tool hidden sm:inline-flex" aria-label={t("লগআউট","Log out")} onClick={async()=>{await logout();pushToast(t("লগআউট সফল হয়েছে।","Logged out successfully."),"success");router.push("/")}}><LogOut/></button>}
      </div>
    </div>
    {panel==="access"&&<div className="mx-auto flex flex-wrap items-center justify-center gap-4 p-4">
      <label>{t("লেখার আকার","Text size")} {Math.round(fontScale*100)}% <input type="range" min="0.9" max="1.5" step=".1" value={fontScale} onChange={e=>setFontScale(+e.target.value)}/></label>
      <label><input type="checkbox" checked={theme==="high-contrast"} onChange={e=>setTheme(e.target.checked?"high-contrast":"light")}/> {t("উচ্চ কনট্রাস্ট","High contrast")}</label>
      <label><input type="checkbox" checked={motion} onChange={e=>reduce(e.target.checked)}/> {t("গতি কমান","Reduce motion")}</label>
      <label><input type="checkbox" checked={spacing} onChange={e=>space(e.target.checked)}/> {t("লাইনের ফাঁক","Line spacing")}</label>
      <button className={autoRead?"btn-primary":"btn-secondary"} onClick={speak} aria-pressed={autoRead}>
        {autoRead?<Square className="h-3.5 w-3.5 fill-current"/>:<Volume2 className="h-4 w-4"/>}
        <span>{autoRead?t("পড়া থামান","Stop reading"):t("পাতা পড়ুন","Read page")}</span>
      </button>
      {message&&<span role="status" className="text-xs font-medium text-[var(--color-text-secondary)]">{message}</span>}
    </div>}
  </header>

  {/* Native Mobile Bottom Tab Bar on Public Pages (replaces top hamburger menu!) */}
  <nav
    aria-label={t("মোবাইল নেভিগেশন","Mobile navigation")}
    className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-[var(--color-border)] bg-[var(--color-surface)]/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-4px_24px_-8px_rgba(0,0,0,0.18)] backdrop-blur-md lg:hidden no-print"
  >
    <Link href="/" className={`flex min-h-12 min-w-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${pathname==="/"?"text-[var(--color-brand-primary)]":"text-[var(--color-text-muted)]"}`}>
      <span className={`flex h-7 w-11 items-center justify-center rounded-full ${pathname==="/"?"bg-[var(--color-success-bg)]":""}`}><HomeIcon className="h-[18px] w-[18px]"/></span>
      <span>{t("হোম","Home")}</span>
    </Link>
    <Link href="/#policy-simulator" className="flex min-h-12 min-w-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-[var(--color-text-muted)]">
      <span className="flex h-7 w-11 items-center justify-center rounded-full"><ShieldCheck className="h-[18px] w-[18px]"/></span>
      <span>{t("যোগ্যতা","Check")}</span>
    </Link>
    <Link href="/features" className={`flex min-h-12 min-w-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${pathname==="/features"?"text-[var(--color-brand-primary)]":"text-[var(--color-text-muted)]"}`}>
      <span className={`flex h-7 w-11 items-center justify-center rounded-full ${pathname==="/features"?"bg-[var(--color-success-bg)]":""}`}><Sparkles className="h-[18px] w-[18px]"/></span>
      <span>{t("টুলস","Tools")}</span>
    </Link>
    <button type="button" onClick={openHelpAssistant} className="flex min-h-12 min-w-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-[var(--color-text-muted)]">
      <span className="flex h-7 w-11 items-center justify-center rounded-full"><MessageSquareText className="h-[18px] w-[18px]"/></span>
      <span>{t("হেল্প","Help")}</span>
    </button>
    <Link href={user?dashboard:"/login"} className={`flex min-h-12 min-w-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${pathname==="/login"?"text-[var(--color-brand-primary)]":"text-[var(--color-text-muted)]"}`}>
      <span className={`flex h-7 w-11 items-center justify-center rounded-full ${pathname==="/login"?"bg-[var(--color-success-bg)]":""}`}>{user?<LayoutDashboard className="h-[18px] w-[18px]"/>:<LogIn className="h-[18px] w-[18px]"/>}</span>
      <span>{user?t("পোর্টাল","Portal"):t("লগইন","Sign in")}</span>
    </Link>
  </nav>
  </>
}
