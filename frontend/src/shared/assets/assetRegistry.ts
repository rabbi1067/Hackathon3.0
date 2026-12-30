export interface RegisteredAsset {
  src: string;
  altBn: string;
  altEn: string;
  width: number;
  height: number;
  source: string;
  license: string;
}

// Only assets that actually exist in frontend/public are registered here.
// See docs/ASSET_SOURCES.md for provenance.
export const ASSET_REGISTRY = {
  heroExamSupport: {
    src: "/brand/exam.webp",
    altBn: "পরীক্ষার্থী উত্তর বলছেন আর পাশের শ্রুতিলেখক লিখছেন",
    altEn: "A student dictating answers to a scribe",
    width: 1536,
    height: 1024,
    source: "Created for this project with OpenAI ImageGen; stored locally, no external hotlink",
    license: "Original project asset (AI-generated, disclosed in docs/AI_DISCLOSURE.md)",
  },
} as const satisfies Record<string, RegisteredAsset>;

export type AssetKey = keyof typeof ASSET_REGISTRY;
