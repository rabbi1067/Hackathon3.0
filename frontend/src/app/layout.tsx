import type { Metadata } from "next";
import { Hind_Siliguri, Inter } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/shared/components/AppContext";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-hind-siliguri",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ShrutiSathi (শ্রুতিসাথী) — Accessible Exam & Scribe Coordination",
  description:
    "Policy-aware accessible examination support and scribe coordination platform for Bangladesh. Domain B — UN SDG 10, Target 10.2.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn" data-theme="dark" className={`${hindSiliguri.variable} ${inter.variable}`}>
      <body className="min-h-screen antialiased">
        <a href="#main-content" className="skip-link">
          Skip to main content / মূল কনটেন্টে যান
        </a>
        <AppProvider>
          <Navbar />
          <main id="main-content" className="mx-auto min-h-[75vh] max-w-7xl px-4 py-8 sm:px-6">
            {children}
          </main>
          <Footer />
        </AppProvider>
      </body>
    </html>
  );
}
