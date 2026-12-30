"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { apiRequest, AuthUser } from "../lib/api";

export type AppTheme = "dark" | "light" | "high-contrast";
export type AppLang = "bn" | "en";

interface AppContextValue {
  theme: AppTheme;
  setTheme: (theme: AppTheme) => void;
  lang: AppLang;
  setLang: (lang: AppLang) => void;
  fontScale: number;
  setFontScale: (scale: number) => void;
  user: AuthUser | null;
  authLoading: boolean;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  announce: (msg: string) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<AppTheme>("dark");
  const [lang, setLangState] = useState<AppLang>("bn");
  const [fontScale, setFontScaleState] = useState<number>(1.0);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [announcement, setAnnouncement] = useState<string>("");

  const refreshUser = useCallback(async () => {
    try {
      const me = await apiRequest<AuthUser>("/api/v1/auth/me");
      setUser(me);
    } catch {
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  // Pick up server-side role/block changes when the tab regains focus.
  useEffect(() => {
    let last = 0;
    const onFocus = () => {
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
      if (!Number.isNaN(savedScale) && savedScale >= 0.9 && savedScale <= 1.6) setFontScaleState(savedScale);
    } catch {
      // ignore storage restrictions
    }
    void refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try { localStorage.setItem("ss-theme", theme); } catch {}
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
    try { localStorage.setItem("ss-lang", lang); } catch {}
  }, [lang]);

  useEffect(() => {
    document.documentElement.style.setProperty("--font-scale", String(fontScale));
    try { localStorage.setItem("ss-font-scale", String(fontScale)); } catch {}
  }, [fontScale]);

  const setTheme = (t: AppTheme) => {
    setThemeState(t);
    setAnnouncement(`Theme switched to ${t}`);
  };
  const setLang = (l: AppLang) => {
    setLangState(l);
    setAnnouncement(l === "bn" ? "ভাষা বাংলায় পরিবর্তন করা হয়েছে" : "Language switched to English");
  };
  const setFontScale = (s: number) => {
    const clamped = Math.max(0.9, Math.min(1.6, Math.round(s * 10) / 10));
    setFontScaleState(clamped);
    setAnnouncement(`Text scale set to ${Math.round(clamped * 100)}%`);
  };
  const logout = async () => {
    try { await apiRequest("/api/v1/auth/logout", { method: "POST" }); } catch {}
    setUser(null);
    setAnnouncement(lang === "bn" ? "সফলভাবে লগআউট হয়েছে" : "Signed out successfully");
  };
  const announce = (msg: string) => {
    setAnnouncement("");
    setTimeout(() => setAnnouncement(msg), 30);
  };

  return (
    <AppContext.Provider
      value={{ theme, setTheme, lang, setLang, fontScale, setFontScale, user, authLoading, refreshUser, logout, announce }}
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
