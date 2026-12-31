"use client";

import Link from "next/link";
import { useApp } from "@/shared/components/AppContext";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { lang } = useApp();
  const isBn = lang === "bn";
  return (
    <section
      role="alert"
      className="mx-auto flex min-h-[50vh] max-w-2xl flex-col items-center justify-center px-6 py-16 text-center"
    >
      <h1 className="text-3xl font-bold">
        {isBn ? "কিছু ভুল হয়েছে" : "Something went wrong"}
      </h1>
      <p className="mt-4 text-base leading-relaxed">
        {isBn
          ? "দুঃখিত, এই পৃষ্ঠাটি লোড করা যায়নি। আবার চেষ্টা করুন বা হোমে ফিরুন।"
          : "Sorry, this page could not be loaded. Please try again or go back home."}
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="btn-primary inline-flex items-center px-6"
        >
          {isBn ? "আবার চেষ্টা করুন" : "Try again"}
        </button>
        <Link href="/" className="btn-secondary inline-flex items-center px-6">
          {isBn ? "হোমে ফিরুন" : "Back to home"}
        </Link>
      </div>
    </section>
  );
}
