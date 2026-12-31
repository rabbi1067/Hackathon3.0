"use client";

import { usePathname } from "next/navigation";
import React from "react";

export function MainContainer({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isDashboard =
    pathname.startsWith("/examinee") ||
    pathname.startsWith("/scribe") ||
    pathname.startsWith("/authority") ||
    pathname.startsWith("/profile") ||
    pathname.startsWith("/settings") ||
    pathname.startsWith("/support") ||
    pathname.startsWith("/docs");

  return (
    <main
      id="main-content"
      className={
        isDashboard
          ? "h-screen w-full overflow-hidden p-2.5 sm:p-3"
          : "mx-auto min-h-[75vh] w-full max-w-7xl px-4 py-6 sm:px-6"
      }
    >
      {children}
    </main>
  );
}
