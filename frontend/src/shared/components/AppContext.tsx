"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { apiRequest, AuthUser } from "../lib/api";

export type AppTheme = "dark" | "light" | "high-contrast";
export type AppLang = "bn" | "en";

interface AppContextValue {
  lineSpacing: boolean;
  setLineSpacing: (value: boolean) => void;
  reduceMotion: boolean;
  setReduceMotion: (value: boolean) => void;
  wideLetters: boolean;
  setWideLetters: (value: boolean) => void;
  boldText: boolean;
  setBoldText: (value: boolean) => void;
  strongFocus: boolean;
  setStrongFocus: (value: boolean) => void;
  underlineLinks: boolean;
  setUnderlineLinks: (value: boolean) => void;

  theme: AppTheme;
  setTheme: (theme: AppTheme) => void;
  lang: AppLang;
  setLang: (lang: AppLang) => void;
  fontScale: number;
  setFontScale: (scale: number) => void;
  user: AuthUser | null;
  authLoading: boolean;
  refreshUser: () => Promise<void>;
  acceptLogin: (user: AuthUser) => void;
  logout: () => Promise<void>;
  announce: (msg: string) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<AppTheme>("light");
  const [lang, setLangState] = useState<AppLang>("bn");
  const [fontScale, setFontScaleState] = useState<number>(1.0);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [announcement, setAnnouncement] = useState<string>("");

  const [lineSpacing, setLineSpacing] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [wideLetters, setWideLetters] = useState(false);
  const [boldText, setBoldText] = useState(false);
  const [strongFocus, setStrongFocus] = useState(false);
  const [underlineLinks, setUnderlineLinks] = useState(false);
  const [ready,setReady]=useState(false);
  const [loadedFor,loaded]=useState("");
  useEffect(() => {
    try {
      setLineSpacing(localStorage.getItem("ss-spacing") === "true");
      setReduceMotion(localStorage.getItem("ss-motion") === "true");
      setWideLetters(localStorage.getItem("ss-letters") === "true");
      setBoldText(localStorage.getItem("ss-weight") === "true");
      setStrongFocus(localStorage.getItem("ss-focus") === "true");
      setUnderlineLinks(localStorage.getItem("ss-links") === "true");
    } catch {
      // ignore storage errors
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const root = document.documentElement;
    root.dataset.spacing = String(lineSpacing);
    root.dataset.motion = String(reduceMotion);
    root.dataset.letters = String(wideLetters);
    root.dataset.weight = String(boldText);
    root.dataset.focusStrong = String(strongFocus);
    root.dataset.links = String(underlineLinks);
    try {
      localStorage.setItem("ss-spacing", String(lineSpacing));
      localStorage.setItem("ss-motion", String(reduceMotion));
      localStorage.setItem("ss-letters", String(wideLetters));
      localStorage.setItem("ss-weight", String(boldText));
      localStorage.setItem("ss-focus", String(strongFocus));
      localStorage.setItem("ss-links", String(underlineLinks));
    } catch {
      // ignore storage errors
    }
  }, [ready,lineSpacing, reduceMotion, wideLetters, boldText, strongFocus, underlineLinks]);


  const preferenceAccount=user?.demoAccount ? undefined : user?.id;
  useEffect(()=>{
    if (!preferenceAccount) {loaded("");return}
    let active=true;
    const account=preferenceAccount;
    apiRequest<{contrastTheme:string;languageCode:string;fontScale:number;reducedMotion:boolean}>("/api/v1/users/preferences")
      .then(p=>{
        if(!active) return;
        if(["light","dark","high-contrast"].includes(p.contrastTheme)){
          setThemeState(p.contrastTheme as AppTheme);
          setLangState(p.languageCode==="en"?"en":"bn");
          setFontScaleState(Math.max(.9,Math.min(1.5,p.fontScale)));
          setReduceMotion(p.reducedMotion);
        }
        loaded(account);
      }).catch(()=>{if(active)setAnnouncement("Preferences unavailable. Using device settings.")});
    return ()=>{active=false};
  },[preferenceAccount]);
  useEffect(()=>{
    if (!ready || !loadedFor || loadedFor!==user?.id || user.demoAccount) return;
    const timer=setTimeout(()=>{
      void apiRequest("/api/v1/users/preferences",{method:"PUT",body:JSON.stringify({
        contrastTheme:theme,languageCode:lang,fontScale,reducedMotion:reduceMotion
      })}).catch(()=>setAnnouncement(lang==="bn"?"শুধু এই ডিভাইসে সংরক্ষিত হয়েছে।":"Saved on this device only."));
    },350);
    return ()=>clearTimeout(timer);
  },[ready,loadedFor,user?.id,user?.demoAccount,theme,lang,fontScale,reduceMotion]);

  // A slow session response from a previous role must never replace a new login.
  const sessionVersion = React.useRef(0);
  const acceptLogin = useCallback((next: AuthUser) => {
    sessionVersion.current++;
    setUser(next);
    setAuthLoading(false);
  }, []);

  const refreshUser = useCallback(async () => {
    const version = ++sessionVersion.current;
    try {
      const me = await apiRequest<AuthUser | undefined>("/api/v1/auth/session");
      if (version === sessionVersion.current) setUser(me ?? null);
    } catch {
      if (version === sessionVersion.current) setUser(null);
    } finally {
      if (version === sessionVersion.current) setAuthLoading(false);
    }
  }, []);

  // Pick up server-side role/block changes when the tab regains focus.
  useEffect(() => {
    let last = 0;
    const onFocus = () => {
      if (document.hidden) return;
      if (Date.now() - last < 15000) return;
      last = Date.now();
      void refreshUser();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [refreshUser]);

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("ss-theme") as AppTheme | null;
      const savedLang = localStorage.getItem("ss-lang") as AppLang | null;
      const savedScale = Number(localStorage.getItem("ss-font-scale"));
      if (!savedTheme && matchMedia("(prefers-color-scheme: dark)").matches) setThemeState("dark");
      if (savedTheme && ["dark", "light", "high-contrast"].includes(savedTheme)) setThemeState(savedTheme);
      if (savedLang && ["bn", "en"].includes(savedLang)) setLangState(savedLang);
      if (!Number.isNaN(savedScale) && savedScale >= 0.9 && savedScale <= 1.5) setFontScaleState(savedScale);
    } catch {
      // ignore storage restrictions
    }
    void refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.setAttribute("data-theme", theme);
    try { localStorage.setItem("ss-theme", theme); } catch {}
  }, [ready,theme]);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.lang = lang;
    try { localStorage.setItem("ss-lang", lang); } catch {}
  }, [ready,lang]);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.style.setProperty("--font-scale", String(fontScale));
    try { localStorage.setItem("ss-font-scale", String(fontScale)); } catch {}
  }, [ready,fontScale]);

  const setTheme = (t: AppTheme) => {
    setThemeState(t);
    setAnnouncement(`Theme switched to ${t}`);
  };
  const setLang = (l: AppLang) => {
    setLangState(l);
    setAnnouncement(l === "bn" ? "ভাষা বাংলায় পরিবর্তন করা হয়েছে" : "Language switched to English");
  };
  const setFontScale = (s: number) => {
    const clamped = Math.max(0.9, Math.min(1.5, Math.round(s * 10) / 10));
    setFontScaleState(clamped);
    setAnnouncement(`Text scale set to ${Math.round(clamped * 100)}%`);
  };
  const logout = async () => {
    try { await apiRequest("/api/v1/auth/logout", { method: "POST" }); } catch {}
    sessionVersion.current++;
    setUser(null);
    setAuthLoading(false);
    setAnnouncement(lang === "bn" ? "সফলভাবে লগআউট হয়েছে" : "Signed out successfully");
  };
  const announce = (msg: string) => {
    setAnnouncement("");
    setTimeout(() => setAnnouncement(msg), 30);
  };

  return (
    <AppContext.Provider
      value={{ lineSpacing, setLineSpacing, reduceMotion, setReduceMotion, wideLetters, setWideLetters, boldText, setBoldText, strongFocus, setStrongFocus, underlineLinks, setUnderlineLinks, theme, setTheme, lang, setLang, fontScale, setFontScale, user, authLoading, refreshUser, acceptLogin, logout, announce }}
    >
      {children}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
