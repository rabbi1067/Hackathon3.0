import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ShrutiSathi (শ্রুতিসাথী) — Accessible Exam & Scribe Coordination",
    short_name: "শ্রুতিসাথী",
    description:
      "Policy-aware accessible examination support and scribe coordination platform for Bangladesh. Domain B — UN SDG 10, Target 10.2.",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f7f2",
    theme_color: "#0e5c45",
    lang: "bn",
    categories: ["education", "productivity"],
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
