"use client";
import Link from "next/link";
import {useApp} from "@/shared/components/AppContext";
export function Footer(){
  const bn=useApp().lang==="bn";
  return <footer className="no-print"><div className="mx-auto flex max-w-7xl flex-wrap items-center gap-6 px-6 py-7">
    <strong className="mr-auto">{bn?"শ্রুতিসাথী":"ShrutiSathi"}</strong>
    <Link href="/#help">{bn?"সহায়তা":"Help"}</Link>
    <Link href="/docs">{bn?"প্রকল্পের তথ্য":"Project information"}</Link>
    <Link href="/login#roles">{bn?"ডেমো অ্যাকাউন্ট":"Demo accounts"}</Link>
  </div></footer>
}
