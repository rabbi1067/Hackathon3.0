export interface RegisteredAsset {
  src: string;
  altBn: string;
  altEn: string;
  width: number;
  height: number;
  source: string;
  license: string;
}

export const ASSET_REGISTRY = {
  heroExamSupport: {
    src: "/brand/hero-exam-support.jpg",
    altBn: "একজন দৃষ্টিপ্রতিবন্ধী শিক্ষার্থী শান্তভাবে শ্রুতিলিপিকারের সাথে পরীক্ষার প্রস্তুতি নিচ্ছেন",
    altEn: "A visually impaired student calmly dictating from braille notes to an attentive peer scribe with a glowing policy verification panel",
    width: 1280,
    height: 720,
    source: "Project-generated editorial artwork (stored locally, no external hotlink)",
    license: "Original project asset",
  },
  trustSafeguarding: {
    src: "/brand/trust-safeguarding.jpg",
    altBn: "সুরক্ষা, আস্থা এবং যাচাইকৃত সংযোগের প্রতীকী গ্লাসমরফিক সেতু ও ঢাল",
    altEn: "Abstract glassmorphic bridge arches symbolizing trust, safeguarding, and verified connection",
    width: 1024,
    height: 1024,
    source: "Project-generated editorial artwork (stored locally, no external hotlink)",
    license: "Original project asset",
  },
} as const satisfies Record<string, RegisteredAsset>;

export type AssetKey = keyof typeof ASSET_REGISTRY;
