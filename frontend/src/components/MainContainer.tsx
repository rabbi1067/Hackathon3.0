"use client";

import { usePathname } from "next/navigation";
import React from "react";
import { useApp } from "@/shared/components/AppContext";

export function MainContainer({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user } = useApp();
  const isDashboard =
    pathname.startsWith("/examinee") ||
    pathname.startsWith("/scribe") ||
    pathname.startsWith("/authority") ||
    pathname.startsWith("/profile") ||
    pathname.startsWith("/settings") ||
    pathname.startsWith("/support") ||
    pathname.startsWith("/docs") ||
    (pathname.startsWith("/features") && !!user);

  return (
    <main
      id="main-content"
      className={
        isDashboard
          ? "h-screen w-full overflow-hidden p-2.5 sm:p-3"
          : "mx-auto min-h-[75vh] w-full max-w-7xl px-4 py-6 pb-24 sm:px-6 lg:pb-10"
      }
    >
      {children}
    </main>
  );
}
