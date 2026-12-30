"use client";

import { ASSET_REGISTRY, AssetKey } from "../assets/assetRegistry";

interface AccessibleImageProps {
  assetKey: AssetKey;
  lang?: "bn" | "en";
  className?: string;
  decorative?: boolean;
  priority?: boolean;
}

export function AccessibleImage({
  assetKey,
  lang = "bn",
  className = "",
  decorative = false,
  priority = false,
}: AccessibleImageProps) {
  const asset = ASSET_REGISTRY[assetKey];
  return (
    <img
      src={asset.src}
      alt={decorative ? "" : lang === "bn" ? asset.altBn : asset.altEn}
      width={asset.width}
      height={asset.height}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      className={className}
    />
  );
}
