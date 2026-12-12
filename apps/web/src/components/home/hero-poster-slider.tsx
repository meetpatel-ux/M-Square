"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Store,
  Truck,
} from "lucide-react";
import { useMSquare } from "@/context/msquare-store";
import { formatINR } from "@/lib/pricing-engine";
import { HeroPoster, PosterTheme } from "@/lib/types";

function getThemeStyles(theme: PosterTheme, overlayOpacity: number) {
  const alpha = Math.min(0.92, Math.max(0.2, overlayOpacity / 100));

  switch (theme) {
    case "silver-mist":
      return {
        backdropGradient: `linear-gradient(105deg, rgba(244, 244, 247, ${Math.min(
          0.95,
          alpha + 0.14
        )}) 0%, rgba(244, 244, 247, ${alpha}) 55%, rgba(235, 236, 240, ${Math.max(
          0.25,
          alpha - 0.25
        )}) 100%)`,
        bottomScrim:
          "linear-gradient(to top, rgba(244, 244, 247, 0.88) 0%, rgba(244, 244, 247, 0.25) 55%, transparent 100%)",
        badgeClass: "bg-[#121316]/10 border-[#121316]/15 text-[#121316]",
        offerClass: "bg-[#d92626] text-white",
        titleClass: "text-[#121316]",
        subtitleClass: "text-[#4c4f59]",
        bodyClass: "text-[#32353d]",
        primaryBtnClass: "bg-[#121316] text-white hover:bg-[#262830]",
        secondaryBtnClass:
          "bg-white/75 hover:bg-white border border-[#121316]/15 text-[#121316]",
        serviceCardClass: "bg-white/80 border-[#121316]/10 text-[#121316]",
        serviceSubText: "text-[#5a5e69]",
        controlClass:
          "bg-white/75 hover:bg-white border border-[#121316]/15 text-[#121316]",
      };
    case "crimson-noir":
      return {
        backdropGradient: `linear-gradient(100deg, rgba(16, 17, 20, ${Math.min(
          0.94,
          alpha + 0.16
        )}) 0%, rgba(16, 17, 20, ${alpha}) 55%, rgba(217, 38, 38, 0.18) 100%)`,
        bottomScrim:
          "linear-gradient(to top, rgba(14, 15, 18, 0.94) 0%, rgba(14, 15, 18, 0.35) 55%, transparent 100%)",
        badgeClass: "bg-white/12 border-white/15 text-white",
        offerClass: "bg-[#d92626] text-white",
        titleClass: "text-white",
        subtitleClass: "text-zinc-300",
        bodyClass: "text-zinc-300",
        primaryBtnClass: "bg-[#d92626] text-white hover:bg-[#b91c1c]",
        secondaryBtnClass:
          "bg-white/12 hover:bg-white/20 border border-white/20 text-white",
        serviceCardClass: "bg-black/55 border-white/15 text-white",
        serviceSubText: "text-zinc-300",
        controlClass:
          "bg-black/55 hover:bg-black/80 border border-white/15 text-white",
      };
    case "slate-split":
      return {
        backdropGradient: `linear-gradient(100deg, rgba(28, 30, 38, ${Math.min(
          0.92,
          alpha + 0.12
        )}) 0%, rgba(28, 30, 38, ${alpha}) 52%, rgba(20, 22, 28, ${Math.max(
          0.25,
          alpha - 0.28
        )}) 100%)`,
        bottomScrim:
          "linear-gradient(to top, rgba(22, 24, 30, 0.88) 0%, rgba(22, 24, 30, 0.35) 50%, transparent 100%)",
        badgeClass: "bg-white/14 border-white/20 text-white",
        offerClass: "bg-white text-[#121316]",
        titleClass: "text-white",
        subtitleClass: "text-zinc-300",
        bodyClass: "text-zinc-200",
        primaryBtnClass: "bg-white text-[#121316] hover:bg-zinc-200",
        secondaryBtnClass:
          "bg-white/12 hover:bg-white/20 border border-white/20 text-white",
        serviceCardClass: "bg-[#1d2028]/78 border-white/15 text-white",
        serviceSubText: "text-zinc-300",
        controlClass:
          "bg-[#1d2028]/75 hover:bg-[#262a34]/90 border border-white/18 text-white",
      };
    case "obsidian-glass":
    default:
      return {
        backdropGradient: `linear-gradient(95deg, rgba(18, 19, 22, ${Math.min(
          0.94,
          alpha + 0.15
        )}) 0%, rgba(18, 19, 22, ${alpha}) 55%, rgba(18, 19, 22, ${Math.max(
          0.22,
          alpha - 0.3
        )}) 100%)`,
        bottomScrim:
          "linear-gradient(to top, rgba(18, 19, 22, 0.92) 0%, rgba(18, 19, 22, 0.35) 55%, transparent 100%)",
        badgeClass: "bg-white/12 border-white/15 text-white",
        offerClass: "bg-[#d92626] text-white",
        titleClass: "text-white",
        subtitleClass: "text-zinc-300",
        bodyClass: "text-zinc-300",
        primaryBtnClass: "bg-white text-[#121316] hover:bg-zinc-200",
        secondaryBtnClass:
          "bg-white/12 hover:bg-white/20 border border-white/20 text-white",
        serviceCardClass: "bg-[#141519]/75 border-white/15 text-white",
        serviceSubText: "text-zinc-300",
        controlClass:
          "bg-[#141519]/75 hover:bg-[#1f2128]/90 border border-white/15 text-white",
      };
  }
}

export function PosterSlideCanvas({
  poster,
  freeAbovePaise,
  compact = false,
}: {
  poster: HeroPoster;
  freeAbovePaise: number;
  compact?: boolean;
}) {
  const styles = getThemeStyles(poster.posterTheme, poster.overlayOpacity);
  const isCentered = poster.textAlignment === "center";
  const isLocalFile =
    poster.imageUrl.startsWith("data:") || poster.imageUrl.startsWith("http");

  return (
    <div
      className={`relative w-full h-full flex items-end ${
        compact
          ? "min-h-[300px] p-5 sm:p-7"
          : "min-h-[440px] lg:min-h-[520px] p-6 sm:p-10 lg:p-12 pb-16 sm:pb-16"
      }`}
    >
      {isLocalFile ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={poster.imageUrl || "/images/hero-editorial.jpg"}
          alt={poster.headlineLine1}
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
      ) : (
        <Image
          src={poster.imageUrl || "/images/hero-editorial.jpg"}
          alt={poster.headlineLine1}
          fill
          priority={!compact}
          sizes="100vw"
          className="object-cover object-center"
        />
      )}

      <div
        className="absolute inset-0 transition-all duration-500"
        style={{ background: styles.backdropGradient }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: styles.bottomScrim }}
      />

      <div
        className={`relative z-10 w-full grid grid-cols-1 ${
          poster.showServiceCards && !isCentered && !compact
            ? "lg:grid-cols-12"
            : ""
        } gap-6 items-end`}
      >
        <div
          className={`${
            poster.showServiceCards && !isCentered && !compact
              ? "lg:col-span-7"
              : isCentered
              ? "max-w-2xl mx-auto text-center flex flex-col items-center"
              : "max-w-xl"
          } space-y-3.5`}
        >
          <div
            className={`flex flex-wrap items-center gap-2 ${
              isCentered ? "justify-center" : ""
            }`}
          >
            {poster.badge && (
              <span
                className={`px-3.5 py-1 rounded-full backdrop-blur-md border text-xs font-semibold tracking-wider uppercase ${styles.badgeClass}`}
              >
                {poster.badge}
              </span>
            )}
            {poster.offerPillText && (
              <span
                className={`px-3.5 py-1 rounded-full text-xs font-semibold tracking-wide ${styles.offerClass}`}
              >
                {poster.offerPillText}
              </span>
            )}
          </div>

          <h1
            className={`${
              compact
                ? "text-2xl sm:text-3xl"
                : "text-4xl sm:text-5xl lg:text-6xl"
            } font-semibold tracking-tight leading-[1.04] ${styles.titleClass}`}
          >
            {poster.headlineLine1}
            {poster.headlineLine2 && (
              <>
                <br />
                <span className={styles.subtitleClass}>
                  {poster.headlineLine2}
                </span>
              </>
            )}
          </h1>

          <p
            className={`${
              compact ? "text-sm line-clamp-1" : "text-base sm:text-lg"
            } max-w-lg leading-relaxed ${styles.bodyClass}`}
          >
            {poster.description}
          </p>

          {!compact && (
            <div
              className={`flex flex-wrap items-center gap-3 pt-1 ${
                isCentered ? "justify-center" : ""
              }`}
            >
              {poster.primaryCtaLabel && (
                <Link
                  href={poster.primaryCtaHref || "#catalog"}
                  className={`px-6 py-3 rounded-full transition-all text-sm font-semibold inline-flex items-center gap-2 ${styles.primaryBtnClass}`}
                >
                  <span>{poster.primaryCtaLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              )}

              {poster.secondaryCtaLabel && (
                <Link
                  href={poster.secondaryCtaHref || "/admin"}
                  className={`px-6 py-3 rounded-full backdrop-blur-md transition-all text-sm font-medium inline-flex items-center gap-2 ${styles.secondaryBtnClass}`}
                >
                  <span>{poster.secondaryCtaLabel}</span>
                </Link>
              )}
            </div>
          )}
        </div>

        {/* Minimal iOS Floating Quick Pills */}
        {poster.showServiceCards && !isCentered && !compact && (
          <div className="lg:col-span-5 flex flex-col gap-3 lg:items-end">
            <div
              className={`w-full max-w-xs rounded-2xl px-4 py-3.5 backdrop-blur-xl border flex items-center gap-3 ${styles.serviceCardClass}`}
            >
              <Store className="w-5 h-5 shrink-0" />
              <div>
                <div className="text-sm font-semibold">Chikhli Pickup · ₹0</div>
                <div className={`text-xs ${styles.serviceSubText}`}>
                  Ready in 2–4 hrs
                </div>
              </div>
            </div>

            <div
              className={`w-full max-w-xs rounded-2xl px-4 py-3.5 backdrop-blur-xl border flex items-center gap-3 ${styles.serviceCardClass}`}
            >
              <Truck className="w-5 h-5 shrink-0" />
              <div>
                <div className="text-sm font-semibold">
                  Navsari &amp; Valsad · 24–48h
                </div>
                <div className={`text-xs ${styles.serviceSubText}`}>
                  Free above {formatINR(freeAbovePaise)}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function HeroPosterSlider() {
  const { heroPosters, posterSliderConfig, freeAbovePaise } = useMSquare();
  const activePosters = heroPosters.filter((p) => p.isActive);
  const slides = activePosters.length > 0 ? activePosters : heroPosters;

  const [indexState, setIndexState] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [paused, setPaused] = useState(false);

  const currentIdx = slides.length > 0 ? indexState % slides.length : 0;
  const activePoster = slides[currentIdx];

  useEffect(() => {
    if (!posterSliderConfig.autoPlay || paused || slides.length <= 1) return;
    const ms = Math.max(3, posterSliderConfig.intervalSeconds) * 1000;
    const timer = window.setInterval(() => {
      setDirection(1);
      setIndexState((prev) => (prev + 1) % slides.length);
    }, ms);
    return () => window.clearInterval(timer);
  }, [
    paused,
    posterSliderConfig.autoPlay,
    posterSliderConfig.intervalSeconds,
    slides.length,
  ]);

  if (!activePoster) return null;

  const styles = getThemeStyles(
    activePoster.posterTheme,
    activePoster.overlayOpacity
  );
  const isSilkSlide = posterSliderConfig.transitionStyle === "silk-slide";

  return (
    <section className="px-3 sm:px-6 pt-2">
      <div className="max-w-7xl mx-auto">
        <div
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          className="relative rounded-[32px] overflow-hidden border border-line min-h-[440px] lg:min-h-[520px] shadow-lg"
        >
          <AnimatePresence mode="wait" initial={false} custom={direction}>
            <motion.div
              key={activePoster.id}
              custom={direction}
              initial={
                isSilkSlide
                  ? { opacity: 0, x: direction * 24 }
                  : { opacity: 0 }
              }
              animate={{ opacity: 1, x: 0 }}
              exit={
                isSilkSlide
                  ? { opacity: 0, x: direction * -24 }
                  : { opacity: 0 }
              }
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="w-full h-full"
            >
              <PosterSlideCanvas
                poster={activePoster}
                freeAbovePaise={freeAbovePaise}
              />
            </motion.div>
          </AnimatePresence>

          {slides.length > 1 && (
            <div className="absolute inset-x-5 sm:inset-x-8 bottom-4 z-20 flex items-center justify-between gap-4 pointer-events-none">
              <div className="pointer-events-auto flex items-center gap-1.5 px-3 py-1.5 rounded-full backdrop-blur-xl bg-black/25 border border-white/15">
                {slides.map((slide, idx) => (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => {
                      setDirection(idx >= currentIdx ? 1 : -1);
                      setIndexState(idx);
                    }}
                    aria-label={`Slide ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                      idx === currentIdx
                        ? "w-6 bg-white"
                        : "w-1.5 bg-white/40 hover:bg-white/70"
                    }`}
                  />
                ))}
              </div>

              <div className="pointer-events-auto flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  className={`p-2 rounded-full backdrop-blur-md transition-all cursor-pointer ${styles.controlClass}`}
                  aria-label="Toggle autoplay"
                >
                  {paused ? (
                    <Play className="w-3.5 h-3.5" />
                  ) : (
                    <Pause className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDirection(-1);
                    setIndexState(
                      (prev) => (prev - 1 + slides.length) % slides.length
                    );
                  }}
                  className={`p-2 rounded-full backdrop-blur-md transition-all cursor-pointer ${styles.controlClass}`}
                  aria-label="Previous poster"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDirection(1);
                    setIndexState((prev) => (prev + 1) % slides.length);
                  }}
                  className={`p-2 rounded-full backdrop-blur-md transition-all cursor-pointer ${styles.controlClass}`}
                  aria-label="Next poster"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
