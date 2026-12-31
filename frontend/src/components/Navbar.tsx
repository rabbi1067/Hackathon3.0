"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { Home as HomeIcon, LayoutDashboard, LogIn, Moon, Sun, Accessibility, LogOut, MessageSquareText, ShieldCheck, Sparkles, Volume2 } from "lucide-react";
import { useApp } from "@/shared/components/AppContext";
import { openHelpAssistant } from "@/components/HelpAssistantWidget";
import { BrandLogo } from "@/components/BrandLogo";

export function Navbar() {
  const {theme,setTheme,lang,setLang,user,logout,fontScale,setFontScale}=useApp();
  const pathname=usePathname();
  const router=useRouter();
  const bn=lang==="bn";
  const t=(a:string,b:string)=>bn?a:b;
  const [panel,open]=useState("");
  const {reduceMotion:motion,setReduceMotion:reduce,lineSpacing:spacing,setLineSpacing:space}=useApp();
  const [activeNav,setActiveNav]=useState("home");
  const [message,setMessage]=useState("");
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
  function speak(){
    if(!window.speechSynthesis) return setMessage(t("এই ব্রাউজারে ভয়েস নেই","Speech unavailable"));
    const speech=window.speechSynthesis;
    if(speech.speaking){speech.cancel();return}
    const reading=new SpeechSynthesisUtterance(document.querySelector("main")?.innerText.slice(0,3000));
    reading.lang=bn?"bn-BD":"en-US";
    reading.onerror=()=>setMessage(t("ডিভাইসের ভয়েস সেটিংস দেখুন","Check device voice settings"));
    speech.speak(reading);
  }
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
    <Link href="/features" className="text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition">{t("নতুন সুবিধা","Features")}</Link>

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
        <Link href={user?dashboard:"/login"} className="btn-primary hidden sm:inline-flex">{user?t("ড্যাশবোর্ড","Dashboard"):t("লগইন","Sign in")}</Link>
        {user&&<button className="tool hidden sm:inline-flex" aria-label={t("লগআউট","Log out")} onClick={async()=>{await logout();router.push("/")}}><LogOut/></button>}
      </div>
    </div>
    {panel==="access"&&<div className="mx-auto flex flex-wrap items-center justify-center gap-4 p-4">
      <label>{t("লেখার আকার","Text size")} {Math.round(fontScale*100)}% <input type="range" min="0.9" max="1.5" step=".1" value={fontScale} onChange={e=>setFontScale(+e.target.value)}/></label>
      <label><input type="checkbox" checked={theme==="high-contrast"} onChange={e=>setTheme(e.target.checked?"high-contrast":"light")}/> {t("উচ্চ কনট্রাস্ট","High contrast")}</label>
      <label><input type="checkbox" checked={motion} onChange={e=>reduce(e.target.checked)}/> {t("গতি কমান","Reduce motion")}</label>
      <label><input type="checkbox" checked={spacing} onChange={e=>space(e.target.checked)}/> {t("লাইনের ফাঁক","Line spacing")}</label>
      <button className="btn-secondary" onClick={speak}><Volume2/>{t("শুনুন / থামুন","Read / Stop")}</button><span role="status">{message}</span>
    </div>}
  </header>

  {/* Native Mobile Bottom Tab Bar on Public Pages (replaces top hamburger menu!) */}
  <nav
    aria-label={t("মোবাইল নেভিগেশন","Mobile navigation")}
    className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-[var(--color-border)] bg-[var(--color-surface)]/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-4px_24px_-8px_rgba(0,0,0,0.18)] backdrop-blur-md lg:hidden no-print"
  >
    <Link href="/" className={`flex min-h-12 min-w-14 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${pathname==="/"?"text-[var(--color-brand-primary)]":"text-[var(--color-text-muted)]"}`}>
      <span className={`flex h-7 w-11 items-center justify-center rounded-full ${pathname==="/"?"bg-[var(--color-success-bg)]":""}`}><HomeIcon className="h-[18px] w-[18px]"/></span>
      <span>{t("হোম","Home")}</span>
    </Link>
    <Link href="/#policy-simulator" className="flex min-h-12 min-w-14 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-[var(--color-text-muted)]">
      <span className="flex h-7 w-11 items-center justify-center rounded-full"><ShieldCheck className="h-[18px] w-[18px]"/></span>
      <span>{t("যোগ্যতা","Check")}</span>
    </Link>
    <Link href="/features" className={`flex min-h-12 min-w-14 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${pathname==="/features"?"text-[var(--color-brand-primary)]":"text-[var(--color-text-muted)]"}`}>
      <span className={`flex h-7 w-11 items-center justify-center rounded-full ${pathname==="/features"?"bg-[var(--color-success-bg)]":""}`}><Sparkles className="h-[18px] w-[18px]"/></span>
      <span>{t("টুলস","Tools")}</span>
    </Link>
    <button type="button" onClick={openHelpAssistant} className="flex min-h-12 min-w-14 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-[var(--color-text-muted)]">
      <span className="flex h-7 w-11 items-center justify-center rounded-full"><MessageSquareText className="h-[18px] w-[18px]"/></span>
      <span>{t("হেল্প","Help")}</span>
    </button>
    <Link href={user?dashboard:"/login"} className={`flex min-h-12 min-w-14 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${pathname==="/login"?"text-[var(--color-brand-primary)]":"text-[var(--color-text-muted)]"}`}>
      <span className={`flex h-7 w-11 items-center justify-center rounded-full ${pathname==="/login"?"bg-[var(--color-success-bg)]":""}`}>{user?<LayoutDashboard className="h-[18px] w-[18px]"/>:<LogIn className="h-[18px] w-[18px]"/>}</span>
      <span>{user?t("পোর্টাল","Portal"):t("লগইন","Sign in")}</span>
    </Link>
  </nav>
  </>
}
