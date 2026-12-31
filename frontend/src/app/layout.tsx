import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Bengali } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/shared/components/AppContext";
import { ToastProvider } from "@/components/ToastProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { MainContainer } from "@/components/MainContainer";
import { HelpAssistantWidget } from "@/components/HelpAssistantWidget";
import { ShortcutHelp } from "@/components/ShortcutHelp";
import { OfflineNotice } from "@/components/OfflineNotice";

const notoBengali = Noto_Sans_Bengali({
  subsets: ["bengali"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-bengali",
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
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: ["/icon.svg"],
    apple: [{ url: "/apple-icon.svg", type: "image/svg+xml" }],
  },
  openGraph: {
    title: "ShrutiSathi (শ্রুতিসাথী)",
    description:
      "Policy-aware accessible examination support and scribe coordination. Domain B — UN SDG 10.2.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0e5c45" },
    { media: "(prefers-color-scheme: dark)", color: "#0c1a17" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn" data-theme="light" className={`${notoBengali.variable} ${inter.variable}`}>
      <body className="min-h-screen antialiased">
        <a href="#main-content" className="skip-link">
          Skip to main content / মূল কনটেন্টে যান
        </a>
        <AppProvider>
          <ToastProvider>
            <Navbar />
            <MainContainer>{children}</MainContainer>
            <Footer />
            <HelpAssistantWidget />
            <ShortcutHelp />
            <OfflineNotice />
          </ToastProvider>
        </AppProvider>
      </body>
    </html>
  );
}
