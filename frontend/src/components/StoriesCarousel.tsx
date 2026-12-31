"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play, Quote, Sparkles } from "lucide-react";
import { useApp } from "@/shared/components/AppContext";

export type StoryItem = {
  id: string;
  initials: string;
  badge: string;
  quote: string;
  authorMeta: string;
  accent: string;
  synthetic: boolean;
};

const STORY_ACCENT: Record<string, string> = {
  FOREST: "bg-[#0e5c45] text-[#f5b82e]",
  MINT: "bg-[#1a4035] text-[#86d8a6]",
  MARIGOLD: "bg-[#f5b82e] text-[#0c1a17]",
};

function circularOffset(index: number, active: number, total: number): number {
  let diff = index - active;
  if (diff > total / 2) diff -= total;
  if (diff < -total / 2) diff += total;
  return diff;
}

export function StoriesCarousel({ stories }: { stories: StoryItem[] }) {
  const { lang, reduceMotion } = useApp();
  const t = (bn: string, en: string) => (lang === "bn" ? bn : en);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [manualPlay, setManualPlay] = useState(false);
  const [hovered, setHovered] = useState(false);

  const count = stories.length;
  const safeActive = count > 0 ? active % count : 0;
  const isPlaying = !paused && (!reduceMotion || manualPlay);

  useEffect(() => {
    if (count <= 1 || !isPlaying || hovered) return;
    const timer = window.setInterval(() => {
      setActive((prev) => (prev + 1) % count);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [count, isPlaying, hovered]);

  if (count === 0) return null;

  const prev = () => setActive((i) => (i - 1 + count) % count);
  const next = () => setActive((i) => (i + 1) % count);

  return (
    <section
      id="stories"
      aria-roledescription="carousel"
      aria-label={t("সাফল্যের গল্প", "Success stories")}
      className="relative space-y-8 overflow-hidden py-4"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setHovered(true)}
      onBlurCapture={() => setHovered(false)}
    >
      {/* Header matching spotlight reference */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--color-brand-primary)]">
            <span className="h-px w-6 bg-[var(--color-brand-primary)]" aria-hidden="true" />
            <span>{t("অভিজ্ঞতা ও প্রভাব", "Stories & Impact")}</span>
          </div>
          <div className="mt-2 flex items-center gap-2.5">
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              {t("সাফল্যের গল্প", "Success stories")}
            </h2>
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--color-brand-accent)]" aria-hidden="true" />
          </div>
          <p className="mt-1.5 text-sm text-[var(--color-text-secondary)]">
            {t("উদাহরণস্বরূপ দৃশ্যকল্প — সম্মতিসাপেক্ষে বাস্তব অভিজ্ঞতা যুক্ত হবে।", "Illustrative scenarios — real stories will be added with consent.")}
          </p>
        </div>
        <Link href="/features" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-brand-primary)] hover:underline">
          {t("সব টুলস দেখুন", "Explore tools")}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {/* Spotlight Perspective Stage */}
      <div className="relative mx-auto flex min-h-[340px] w-full items-center justify-center sm:min-h-[360px]">
        {/* Edge Fade Masks on Desktop */}
        <div className="pointer-events-none absolute inset-y-0 left-0 z-20 hidden w-16 bg-gradient-to-r from-[var(--color-bg)] to-transparent lg:block" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-20 hidden w-16 bg-gradient-to-l from-[var(--color-bg)] to-transparent lg:block" />

        {/* Left / Right Nav Controls (placed cleanly at outer edges on desktop, bottom-clear on mobile) */}
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label={t("আগের গল্প", "Previous story")}
              className="absolute left-1 top-1/2 z-30 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--color-border-strong)] bg-[var(--color-surface)]/95 text-[var(--color-text-primary)] shadow-md backdrop-blur transition hover:border-[var(--color-brand-primary)] hover:text-[var(--color-brand-primary)] sm:h-10 sm:w-10 lg:left-4"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label={t("পরের গল্প", "Next story")}
              className="absolute right-1 top-1/2 z-30 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--color-border-strong)] bg-[var(--color-surface)]/95 text-[var(--color-text-primary)] shadow-md backdrop-blur transition hover:border-[var(--color-brand-primary)] hover:text-[var(--color-brand-primary)] sm:h-10 sm:w-10 lg:right-4"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}

        {/* Positioned Cards */}
        <div className="relative flex h-[340px] w-full items-center justify-center sm:h-[360px]">
          {stories.map((story, idx) => {
            const offset = count === 1 ? 0 : circularOffset(idx, safeActive, count);
            const abs = Math.abs(offset);
            if (abs > 2) return null;

            const isCenter = offset === 0;
            const translateX =
              offset === 0 ? "0%" :
              offset === -1 ? "-96%" :
              offset === 1 ? "96%" :
              offset === -2 ? "-180%" : "180%";
            const scale = isCenter ? 1 : abs === 1 ? 0.88 : 0.78;
            const opacity = isCenter ? 1 : abs === 1 ? 0.62 : 0.22;
            const zIndex = isCenter ? 20 : abs === 1 ? 10 : 1;

            return (
              <figure
                key={story.id}
                onClick={() => !isCenter && setActive(idx)}
                aria-hidden={!isCenter}
                style={{
                  transform: `translateX(${translateX}) scale(${scale})`,
                  opacity,
                  zIndex,
                }}
                className={`absolute flex w-[92%] max-w-[390px] flex-col justify-between rounded-3xl border p-6 transition-all duration-700 ease-out sm:w-[370px] sm:p-7 ${
                  isCenter
                    ? "min-h-[310px] border-[var(--color-brand-primary)]/70 bg-[var(--color-surface)] shadow-[0_20px_60px_-15px_rgba(14,92,69,0.28)]"
                    : "min-h-[280px] cursor-pointer border-[var(--color-border)] bg-[var(--color-surface)]/95 hover:opacity-85"
                } ${abs === 1 ? "hidden md:flex" : abs === 2 ? "hidden xl:flex" : "flex"}`}
              >
                <div>
                  <span
                    aria-hidden="true"
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-full border ${
                      isCenter
                        ? "border-[var(--color-brand-primary)]/50 bg-[var(--color-success-bg)] text-[var(--color-brand-primary)]"
                        : "border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] text-[var(--color-text-muted)]"
                    }`}
                  >
                    <Quote className="h-4 w-4" />
                  </span>

                  <blockquote className={`mt-5 leading-relaxed text-[var(--color-text-primary)] ${isCenter ? "text-[15px] font-medium" : "text-sm"}`}>
                    “{story.quote}”
                  </blockquote>
                </div>

                <div className="mt-6 space-y-4">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-brand-primary)]/35 bg-[var(--color-success-bg)] px-3 py-1 text-[11px] font-semibold text-[var(--color-brand-primary)]">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    {story.badge}
                  </span>

                  <figcaption className="flex items-center justify-between gap-3 border-t border-[var(--color-border)] pt-3.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        aria-hidden="true"
                        className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-extrabold tracking-wide shadow-sm ${
                          STORY_ACCENT[story.accent] ?? STORY_ACCENT.FOREST
                        }`}
                      >
                        {story.initials}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-[var(--color-text-primary)]">{story.badge}</div>
                        <div className="truncate text-[11px] text-[var(--color-text-muted)]">{story.authorMeta}</div>
                      </div>
                    </div>
                    {story.synthetic && (
                      <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                        {t("নমুনা", "Sample")}
                      </span>
                    )}
                  </figcaption>
                </div>
              </figure>
            );
          })}
        </div>
      </div>

      {/* Bottom Controls: Pagination Dots + Play/Pause */}
      {count > 1 && (
        <div className="flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => {
              if (isPlaying) {
                setPaused(true);
                setManualPlay(false);
              } else {
                setPaused(false);
                setManualPlay(true);
              }
            }}
            aria-label={isPlaying ? t("থামান", "Pause autoplay") : t("চালু করুন", "Resume autoplay")}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] transition hover:border-[var(--color-brand-primary)] hover:text-[var(--color-brand-primary)]"
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          </button>

          <div className="flex items-center gap-2" role="tablist" aria-label={t("গল্প নির্বাচন", "Choose story")}>
            {stories.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={idx === safeActive}
                aria-label={`${s.badge} (${idx + 1}/${count})`}
                onClick={() => setActive(idx)}
                className={`h-2 rounded-full transition-all duration-300 ${
                  idx === safeActive
                    ? "w-8 bg-[var(--color-brand-primary)]"
                    : "w-2 bg-[var(--color-border-strong)] hover:bg-[var(--color-text-muted)]"
                }`}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
