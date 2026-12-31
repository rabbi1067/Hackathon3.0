"use client";

import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";
import { useApp } from "@/shared/components/AppContext";

/**
 * Honest offline banner: tells the user the connection dropped and that
 * actions need internet. No service worker, no fake offline capability —
 * the page they already loaded stays readable, nothing is queued silently.
 */
export function OfflineNotice() {
  const { lang } = useApp();
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  if (!offline) return null;

  const bn = lang === "bn";
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 bottom-0 z-[90] flex items-center justify-center gap-2 border-t border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] px-4 py-2.5 text-center text-sm font-semibold text-[var(--color-text-primary)]"
    >
      <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>
        {bn
          ? "ইন্টারনেট সংযোগ নেই — এই পেজটি পড়া যাবে, কিন্তু কোনো কাজ পাঠানো যাবে না। সংযোগ ফিরলে আবার চেষ্টা করুন।"
          : "No internet connection — this page stays readable, but actions cannot be sent. Please retry when you are back online."}
      </span>
    </div>
  );
}
