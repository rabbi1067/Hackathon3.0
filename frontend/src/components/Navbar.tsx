"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { BookOpen, Moon, Sun, Accessibility, LogOut, Menu, X, Volume2 } from "lucide-react";
import { useApp } from "@/shared/components/AppContext";

export function Navbar() {
  const {theme,setTheme,lang,setLang,user,logout,fontScale,setFontScale}=useApp();
  const pathname=usePathname();
  const router=useRouter();
  const bn=lang==="bn";
  const t=(a:string,b:string)=>bn?a:b;
  const [panel,open]=useState("");
  const [motion,reduce]=useState(false);
  const [spacing,space]=useState(false);
  const [activeNav,setActiveNav]=useState("home");
  const [message,setMessage]=useState("");
  useEffect(()=>{
    try {
      reduce(localStorage.getItem("ss-motion")==="true");
      space(localStorage.getItem("ss-spacing")==="true");
    } catch {}
    const close=(e:KeyboardEvent)=>{if(e.key==="Escape") open("")};
    window.addEventListener("keydown",close);
    return ()=>window.removeEventListener("keydown",close);
  },[]);
  useEffect(()=>{
    document.documentElement.dataset.motion=String(motion);
    document.documentElement.dataset.spacing=String(spacing);
    try {
      localStorage.setItem("ss-motion",String(motion));
      localStorage.setItem("ss-spacing",String(spacing));
    } catch {}
  },[motion,spacing]);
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
  if(pathname.startsWith("/examinee")||pathname.startsWith("/scribe")||pathname.startsWith("/authority")||pathname.startsWith("/profile")||pathname.startsWith("/settings")||pathname.startsWith("/support")||pathname.startsWith("/docs")||pathname.startsWith("/roadmap")) return null;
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
  return <header className="site-head no-print" onClick={e=>{if((e.target as Element).closest("a")) open("")}}>
    <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-4 sm:px-6">
      <Link href="/" className="wordmark"><span className="symbol"><BookOpen size={25}/></span>{t("শ্রুতিসাথী","ShrutiSathi")}</Link>
      <nav className="nav-links hidden lg:flex gap-6 font-semibold">{links}</nav>
      <div className="flex items-center gap-1 sm:gap-2">
        <button onClick={()=>setLang(bn?"en":"bn")} className="tool font-semibold">{bn?"EN":"বাং"}</button>
        <button className="tool" aria-label={theme==="dark"?t("দিন","Light"):t("রাত","Dark")} onClick={()=>setTheme(theme==="dark"?"light":"dark")}>{theme==="dark"?<Sun/>:<Moon/>}</button>
        <button className="tool" aria-expanded={panel==="access"} aria-label={t("সহায়ক সেটিংস","Accessibility")} onClick={()=>open(panel==="access"?"":"access")}><Accessibility/></button>
        <Link href={user?dashboard:"/login"} className="btn-primary hidden sm:inline-flex">{user?t("ড্যাশবোর্ড","Dashboard"):t("লগইন","Sign in")}</Link>
        {user&&<button className="tool" aria-label={t("লগআউট","Log out")} onClick={async()=>{await logout();router.push("/")}}><LogOut/></button>}
        <button className="tool mobile-toggle lg:hidden" aria-label={t("মেনু","Menu")} aria-expanded={panel==="menu"} onClick={()=>open(panel==="menu"?"":"menu")}>{panel==="menu"?<X/>:<Menu/>}</button>
      </div>
    </div>
    {panel==="menu"&&<nav className="grid gap-5 p-5 lg:hidden">{links}<Link href={user?dashboard:"/login"} className="btn-primary">{user?t("ড্যাশবোর্ড","Dashboard"):t("লগইন","Sign in")}</Link></nav>}
    {panel==="access"&&<div className="mx-auto flex flex-wrap items-center justify-center gap-4 p-4">
      <label>{t("লেখার আকার","Text size")} {Math.round(fontScale*100)}% <input type="range" min="1" max="1.6" step=".1" value={fontScale} onChange={e=>setFontScale(+e.target.value)}/></label>
      <label><input type="checkbox" checked={theme==="high-contrast"} onChange={e=>setTheme(e.target.checked?"high-contrast":"light")}/> {t("উচ্চ কনট্রাস্ট","High contrast")}</label>
      <label><input type="checkbox" checked={motion} onChange={e=>reduce(e.target.checked)}/> {t("গতি কমান","Reduce motion")}</label>
      <label><input type="checkbox" checked={spacing} onChange={e=>space(e.target.checked)}/> {t("লাইনের ফাঁক","Line spacing")}</label>
      <button className="btn-secondary" onClick={speak}><Volume2/>{t("শুনুন / থামুন","Read / Stop")}</button><span role="status">{message}</span>
    </div>}
  </header>
}
