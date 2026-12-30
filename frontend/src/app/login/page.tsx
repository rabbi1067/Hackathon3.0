"use client";

import { FormEvent, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, ShieldCheck, UserCheck, Users, Eye, EyeOff } from "lucide-react";
import { useApp } from "@/shared/components/AppContext";
import { apiRequest, ApiClientError, AuthUser } from "@/shared/lib/api";

const DEMO_ACCOUNTS = [
  {
    role: "EXAMINEE",
    email: "examinee@shrutisathi.demo",
    titleBn: "পরীক্ষার্থী (Examinee)",
    titleEn: "Examinee Demo",
    descBn: "আবেদন তৈরি, ম্যাচিং, ব্যাকআপ প্রমোশন, SOS লিংক ও বাংলা প্রিন্ট খসড়া।",
    descEn: "Create exam requests, view matches, SOS links & printable drafts.",
    dest: "/examinee",
    icon: UserCheck,
  },
  {
    role: "SCRIBE",
    email: "scribe@shrutisathi.demo",
    titleBn: "শ্রুতিলিপিকার (Scribe)",
    titleEn: "Scribe Demo (Class 8)",
    descBn: "আমন্ত্রণ গ্রহণ/প্রত্যাহার, চ্যাপেরন ও অভিভাবক সম্মতি স্ট্যাটাস।",
    descEn: "Accept/withdraw assignments and track safeguarding status.",
    dest: "/scribe",
    icon: Users,
  },
  {
    role: "AUTHORITY",
    email: "authority@shrutisathi.demo",
    titleBn: "পরীক্ষা কর্তৃপক্ষ (Authority)",
    titleEn: "Exam Authority Demo",
    descBn: "অনুমোদন/বাতিল সিদ্ধান্ত, কেন্দ্র অবহিতকরণ ও অডিট ট্রেইল।",
    descEn: "Approve/reject nominations with reasons, notify centres & audit.",
    dest: "/authority",
    icon: ShieldCheck,
  },
  { role:"SCRIBE", email:"scribe2@shrutisathi.demo",titleBn:"বিকল্প শ্রুতিলেখক",titleEn:"Backup scribe",descBn:"বিকল্প দায়িত্ব গ্রহণ করুন।",descEn:"Accept a backup assignment.",dest:"/scribe",icon:Users },
  { role:"ADMIN",email:"admin@shrutisathi.demo",titleBn:"অ্যাডমিন",titleEn:"Administrator",descBn:"রিপোর্ট ও ব্যবহারকারী দেখুন।",descEn:"Review reports and accounts.",dest:"/authority",icon:ShieldCheck },
];

export default function LoginPage() {
  const router = useRouter();
  const { lang, refreshUser, announce } = useApp();
  const isBn = lang === "bn";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const performLogin = async (loginEmail: string, loginPass: string, redirectTo?: string) => {
    setError(null);
    setLoading(true);
    try {
      const user = await apiRequest<AuthUser>("/api/v1/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: loginEmail, password: loginPass }),
      });
      await refreshUser();
      announce(`Signed in as ${user.role}`);
      if (redirectTo) router.push(redirectTo);
      else if (user.role === "AUTHORITY" || user.role === "ADMIN") router.push("/authority");
      else if (user.role === "SCRIBE") router.push("/scribe");
      else router.push("/examinee");
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Login failed. Make sure the backend is running.");
    } finally {
      setLoading(false);
    }
  };

  const [signup,register]=useState(false);
  const [scribe,choose]=useState(false);
  const [visible,show]=useState(false);
  const t=(bn:string,en:string)=>isBn?bn:en;
  useEffect(()=>{
    const join=new URLSearchParams(location.search).get("join");
    if(location.hash==="#roles") document.getElementById("roles")?.setAttribute("open","");
    if(join){register(true);choose(join==="scribe")}
  },[]);
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    const handle=email.trim().toLowerCase();
    if(!signup) return performLogin(handle.includes("@")?handle:handle+"@shrutisathi.demo",password);
    setLoading(true);setError(null);
    const fields=Object.fromEntries(new FormData(e.currentTarget));
    try {
      const created=await apiRequest<{email:string}>("/api/v1/auth/register",{
        method:"POST",body:JSON.stringify({...fields,handle,password,role:scribe?"SCRIBE":"EXAMINEE",grade:scribe?Number(fields.grade):undefined})
      });
      await performLogin(created.email,password);
    } catch(e){setError(e instanceof Error?e.message:"Please try again")}
    finally{setLoading(false)}
  }
  return <div className="auth-layout">
    <div className="auth-art"><img src="/brand/exam.webp" alt=""/><p>{t("পরীক্ষায় সমান সুযোগ, সবার অধিকার।","Equal access to every exam.")}</p></div>
    <div className="auth-panel">
      <h1>{signup?t("অ্যাকাউন্ট খুলুন","Create an account"):t("স্বাগতম","Welcome back")}</h1>
      <p>{signup?t("শুধু কাল্পনিক তথ্য দিন।","Use fictional data only."):t("শ্রুতিসাথীতে লগইন করুন।","Sign in to ShrutiSathi.")}</p>
      <form className="grid gap-4 my-5" onSubmit={submit}>
        {signup&&<>
          <label>{t("আমি একজন","I am a")}<select className="input-field" value={scribe?"SCRIBE":"EXAMINEE"} onChange={e=>choose(e.target.value==="SCRIBE")}>
            <option value="EXAMINEE">{t("পরীক্ষার্থী","Student")}</option><option value="SCRIBE">{t("শ্রুতিলেখক","Scribe")}</option>
          </select></label>
          <label>{t("ছদ্মনাম","Display alias")}<input className="input-field" name="name" required maxLength={80}/></label>
          {scribe&&<fieldset className="grid gap-3 sm:grid-cols-2">
            <label>{t("শ্রেণি","Grade")}<input className="input-field" type="number" name="grade" min={1} max={16} required/></label>
            <label>{t("কাল্পনিক জন্মতারিখ","Fictional birth date")}<input className="input-field" type="date" name="birth" required/></label>
            {Object.entries({institution:t("প্রতিষ্ঠান","Institution"),area:t("এলাকা","Area"),languages:t("ভাষা","Languages"),subjects:t("বিষয়","Subjects")}).map(([name,label])=><label key={name}>{label}<input className="input-field" required name={name} maxLength={120}/></label>)}
            <p className="sm:col-span-2">{t("যাচাইয়ের পর আপনার নাম তালিকায় আসবে।","An administrator must verify your profile before matching.")}</p>
          </fieldset>}
        </>}
        <label>{signup?t("ইউজারনেম","Username"):t("ইউজারনেম বা ইমেইল","Username or email")}
          <input value={email} required autoComplete="username" pattern={signup?"[a-zA-Z0-9_\\-]{3,40}":undefined} className="input-field" onChange={e=>setEmail(e.target.value)}/>
          {signup&&<small>{t("৩–৪০টি ইংরেজি অক্ষর, সংখ্যা বা আন্ডারস্কোর","3–40 letters, digits or underscores")}</small>}
        </label>
        <label htmlFor="pass">{t("পাসওয়ার্ড","Password")}{signup&&t(" (অন্তত ১০ অক্ষর)"," (10+ characters)")}</label>
        <div className="relative -mt-3"><input id="pass" className="input-field pr-14" type={visible?"text":"password"} minLength={signup?10:1} maxLength={72} required autoComplete={signup?"new-password":"current-password"} value={password} onChange={e=>setPassword(e.target.value)}/>
          <button type="button" className="tool absolute top-1 right-1" aria-label={visible?t("লুকান","Hide password"):t("দেখুন","Show password")} onClick={()=>show(!visible)}>{visible?<EyeOff/>:<Eye/>}</button></div>
        {error&&<p role="alert" className="text-red-300">{error}</p>}
        <button disabled={loading} className="btn-primary">{loading?"…":signup?t("অ্যাকাউন্ট খুলুন","Create account"):t("লগইন করুন","Sign in")} <ArrowRight size={19}/></button>
      </form>
      <button className="text-link" onClick={()=>{register(!signup);setError(null);setPassword("");setEmail("")}}>{signup?t("আগেই অ্যাকাউন্ট আছে? লগইন করুন","Already registered? Sign in"):t("নতুন ব্যবহারকারী? অ্যাকাউন্ট খুলুন","New here? Create an account")}</button>
      <details id="roles" className="mt-6 border-t border-[var(--color-border)] pt-4" >
        <summary>{t("ডেমো অ্যাকাউন্ট","Demo accounts")}</summary>
        <div className="grid gap-2 mt-3">{DEMO_ACCOUNTS.map(a=><button disabled={loading} key={a.email} className="btn-secondary" onClick={()=>performLogin(a.email,"DemoPass@2026",a.dest)}><a.icon size={18}/>{t(a.titleBn,a.titleEn)}</button>)}</div>
      </details>
    </div>
  </div>
}
