"use client";

import React, { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { useMSquare } from "@/context/msquare-store";
import { POSTER_THEME_PRESETS, STUDIO_IMAGE_GALLERY } from "@/lib/seed-data";
import { HeroPoster, PosterTheme } from "@/lib/types";
import { PosterSlideCanvas } from "@/components/home/hero-poster-slider";
import { compressAndUploadImage } from "@/lib/upload-client";

export function AdminPostersTab() {
  const {
    heroPosters,
    posterSliderConfig,
    freeAbovePaise,
    addHeroPoster,
    updateHeroPoster,
    deleteHeroPoster,
    moveHeroPoster,
    updatePosterSliderConfig,
  } = useMSquare();

  const [selectedPosterId, setSelectedPosterId] = useState<string>(
    heroPosters[0]?.id ?? ""
  );
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const selectedPoster: HeroPoster | undefined =
    heroPosters.find((p) => p.id === selectedPosterId) ?? heroPosters[0];

  const handleCreatePoster = () => {
    const created = addHeroPoster({
      isActive: true,
      badge: "DAILY OFFER",
      headlineLine1: "New Arrival.",
      headlineLine2: "Today Only.",
      description: "Chikhli Pickup ₹0 · Navsari & Valsad 24–48h.",
      offerPillText: "20% OFF",
      primaryCtaLabel: "Shop Now",
      primaryCtaHref: "#catalog",
      secondaryCtaLabel: "Men",
      secondaryCtaHref: "/shop/men",
      imageUrl: "/images/hoodie.jpg",
      posterTheme: "crimson-noir",
      overlayOpacity: 62,
      textAlignment: "left",
      showServiceCards: true,
    });
    setSelectedPosterId(created.id);
  };

  const handleDuplicate = (poster: HeroPoster) => {
    const { id: _ignored, ...rest } = poster;
    void _ignored;
    const copy = addHeroPoster({
      ...rest,
      headlineLine1: `${rest.headlineLine1} (Copy)`,
    });
    setSelectedPosterId(copy.id);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedPoster) return;
    try {
      setUploadNotice("Uploading...");
      const blobUrl = await compressAndUploadImage(file, "posters", 1440);
      updateHeroPoster(selectedPoster.id, { imageUrl: blobUrl });
      setUploadNotice("Saved to Cloud");
      setTimeout(() => setUploadNotice(null), 2200);
    } catch {
      setUploadNotice("Upload failed");
    }
    e.target.value = "";
  };

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="glass-surface rounded-[28px] p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-ink">Offer Posters</h2>
          <p className="text-sm text-ink-muted">
            Customize themes, text, buttons &amp; slides
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-sm">
          <button
            type="button"
            onClick={() =>
              updatePosterSliderConfig({
                autoPlay: !posterSliderConfig.autoPlay,
              })
            }
            className={`px-3.5 py-2 rounded-full font-medium cursor-pointer ${
              posterSliderConfig.autoPlay
                ? "bg-accent text-accent-ink"
                : "bg-field text-ink-soft"
            }`}
          >
            Auto: {posterSliderConfig.autoPlay ? "ON" : "OFF"}
          </button>

          <select
            value={posterSliderConfig.intervalSeconds}
            onChange={(e) =>
              updatePosterSliderConfig({
                intervalSeconds: Number(e.target.value),
              })
            }
            className="rounded-full bg-field-solid border border-line px-3 py-2 font-mono text-ink"
          >
            <option value={4}>4s</option>
            <option value={6}>6s</option>
            <option value={8}>8s</option>
            <option value={10}>10s</option>
          </select>

          <select
            value={posterSliderConfig.transitionStyle}
            onChange={(e) =>
              updatePosterSliderConfig({
                transitionStyle: e.target.value as "silk-slide" | "smooth-fade",
              })
            }
            className="rounded-full bg-field-solid border border-line px-3 py-2 text-ink"
          >
            <option value="silk-slide">Slide</option>
            <option value="smooth-fade">Fade</option>
          </select>

          <button
            type="button"
            onClick={handleCreatePoster}
            className="btn-crimson px-4 py-2 rounded-full font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Poster</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Slide Selector */}
        <div className="xl:col-span-4 glass-surface rounded-[28px] p-4 space-y-2.5">
          {heroPosters.map((poster, idx) => {
            const isSelected = selectedPoster?.id === poster.id;
            return (
              <div
                key={poster.id}
                className={`rounded-2xl p-3 border transition-all ${
                  isSelected
                    ? "bg-field border-ink ring-1 ring-ink"
                    : "bg-field/50 border-line"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedPosterId(poster.id)}
                  className="w-full text-left flex items-center gap-3 cursor-pointer"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={poster.imageUrl}
                    alt={poster.headlineLine1}
                    className="w-12 h-14 rounded-xl object-cover border border-line shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-mono text-ink-muted">
                        #{idx + 1}
                      </span>
                      <span
                        className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                          poster.isActive
                            ? "bg-crimson text-white"
                            : "bg-field text-ink-muted"
                        }`}
                      >
                        {poster.isActive ? "Live" : "Hidden"}
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-ink truncate mt-1">
                      {poster.headlineLine1}
                    </div>
                  </div>
                </button>

                <div className="flex justify-end gap-1 pt-2 mt-2 border-t border-line">
                  <button
                    type="button"
                    onClick={() =>
                      updateHeroPoster(poster.id, { isActive: !poster.isActive })
                    }
                    className="glass-pill p-1.5 rounded-full text-ink-soft hover:text-ink cursor-pointer"
                  >
                    {poster.isActive ? (
                      <Eye className="w-3.5 h-3.5" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveHeroPoster(poster.id, "up")}
                    className="glass-pill p-1.5 rounded-full text-ink-soft hover:text-ink disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === heroPosters.length - 1}
                    onClick={() => moveHeroPoster(poster.id, "down")}
                    className="glass-pill p-1.5 rounded-full text-ink-soft hover:text-ink disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicate(poster)}
                    className="glass-pill p-1.5 rounded-full text-ink-soft hover:text-ink cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={heroPosters.length <= 1}
                    onClick={() => deleteHeroPoster(poster.id)}
                    className="glass-pill p-1.5 rounded-full text-ink-soft hover:text-crimson disabled:opacity-30 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Live Preview & Controls */}
        {selectedPoster && (
          <div className="xl:col-span-8 space-y-5">
            <div className="glass-surface rounded-[28px] p-3">
              <div className="rounded-[22px] overflow-hidden border border-line">
                <PosterSlideCanvas
                  poster={selectedPoster}
                  freeAbovePaise={freeAbovePaise}
                  compact
                />
              </div>
            </div>

            {/* Theme Presets */}
            <div className="glass-surface rounded-[28px] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-ink">
                  Poster Theme
                </span>
                {uploadNotice && (
                  <span className="text-sm font-semibold text-crimson">
                    {uploadNotice}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {POSTER_THEME_PRESETS.map((preset) => {
                  const active = selectedPoster.posterTheme === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        updateHeroPoster(selectedPoster.id, {
                          posterTheme: preset.id as PosterTheme,
                        })
                      }
                      className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                        active
                          ? "border-crimson ring-1 ring-crimson bg-field"
                          : "border-line bg-field/50"
                      }`}
                    >
                      <span
                        className="w-7 h-7 rounded-full border border-line-strong flex items-center justify-center text-xs font-bold mb-1.5"
                        style={{
                          backgroundColor: preset.swatchBg,
                          color: preset.swatchText,
                        }}
                      >
                        M
                      </span>
                      <div className="text-sm font-semibold text-ink">
                        {preset.name}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-line text-sm">
                <div>
                  <div className="flex justify-between text-ink-muted mb-1">
                    <span>Overlay</span>
                    <span className="font-mono text-ink">
                      {selectedPoster.overlayOpacity}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={90}
                    value={selectedPoster.overlayOpacity}
                    onChange={(e) =>
                      updateHeroPoster(selectedPoster.id, {
                        overlayOpacity: Number(e.target.value),
                      })
                    }
                    className="w-full accent-crimson cursor-pointer"
                  />
                </div>

                <div>
                  <span className="block text-ink-muted mb-1">Alignment</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(["left", "center"] as const).map((align) => (
                      <button
                        key={align}
                        type="button"
                        onClick={() =>
                          updateHeroPoster(selectedPoster.id, {
                            textAlignment: align,
                          })
                        }
                        className={`py-2 rounded-full text-sm capitalize cursor-pointer ${
                          selectedPoster.textAlignment === align
                            ? "bg-accent text-accent-ink font-semibold"
                            : "bg-field text-ink-soft"
                        }`}
                      >
                        {align}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-ink-muted mb-1">
                    Pickup/Delivery Cards
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateHeroPoster(selectedPoster.id, {
                        showServiceCards: !selectedPoster.showServiceCards,
                      })
                    }
                    className={`w-full py-2 rounded-full text-sm font-semibold cursor-pointer ${
                      selectedPoster.showServiceCards
                        ? "bg-accent text-accent-ink"
                        : "bg-field text-ink-soft"
                    }`}
                  >
                    {selectedPoster.showServiceCards ? "Visible" : "Hidden"}
                  </button>
                </div>
              </div>
            </div>

            {/* Text & Image Inputs */}
            <div className="glass-surface rounded-[28px] p-5 space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={selectedPoster.badge}
                  onChange={(e) =>
                    updateHeroPoster(selectedPoster.id, {
                      badge: e.target.value,
                    })
                  }
                  placeholder="Badge (e.g. DROP 01)"
                  className="rounded-2xl bg-field border border-line px-3.5 py-2.5 text-ink"
                />
                <input
                  type="text"
                  value={selectedPoster.offerPillText}
                  onChange={(e) =>
                    updateHeroPoster(selectedPoster.id, {
                      offerPillText: e.target.value,
                    })
                  }
                  placeholder="Offer Pill (e.g. 25% OFF)"
                  className="rounded-2xl bg-field border border-line px-3.5 py-2.5 text-ink"
                />
                <input
                  type="text"
                  value={selectedPoster.headlineLine1}
                  onChange={(e) =>
                    updateHeroPoster(selectedPoster.id, {
                      headlineLine1: e.target.value,
                    })
                  }
                  placeholder="Headline 1"
                  className="rounded-2xl bg-field border border-line px-3.5 py-2.5 text-ink font-semibold"
                />
                <input
                  type="text"
                  value={selectedPoster.headlineLine2}
                  onChange={(e) =>
                    updateHeroPoster(selectedPoster.id, {
                      headlineLine2: e.target.value,
                    })
                  }
                  placeholder="Headline 2"
                  className="rounded-2xl bg-field border border-line px-3.5 py-2.5 text-ink"
                />
              </div>

              <input
                type="text"
                value={selectedPoster.description}
                onChange={(e) =>
                  updateHeroPoster(selectedPoster.id, {
                    description: e.target.value,
                  })
                }
                placeholder="Short 1-line subtitle"
                className="w-full rounded-2xl bg-field border border-line px-3.5 py-2.5 text-ink"
              />

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <input
                  type="text"
                  value={selectedPoster.primaryCtaLabel}
                  onChange={(e) =>
                    updateHeroPoster(selectedPoster.id, {
                      primaryCtaLabel: e.target.value,
                    })
                  }
                  placeholder="Button 1"
                  className="rounded-2xl bg-field border border-line px-3 py-2 text-ink"
                />
                <input
                  type="text"
                  value={selectedPoster.primaryCtaHref}
                  onChange={(e) =>
                    updateHeroPoster(selectedPoster.id, {
                      primaryCtaHref: e.target.value,
                    })
                  }
                  placeholder="#catalog"
                  className="rounded-2xl bg-field border border-line px-3 py-2 font-mono text-ink-muted"
                />
                <input
                  type="text"
                  value={selectedPoster.secondaryCtaLabel}
                  onChange={(e) =>
                    updateHeroPoster(selectedPoster.id, {
                      secondaryCtaLabel: e.target.value,
                    })
                  }
                  placeholder="Button 2"
                  className="rounded-2xl bg-field border border-line px-3 py-2 text-ink"
                />
                <input
                  type="text"
                  value={selectedPoster.secondaryCtaHref}
                  onChange={(e) =>
                    updateHeroPoster(selectedPoster.id, {
                      secondaryCtaHref: e.target.value,
                    })
                  }
                  placeholder="/admin"
                  className="rounded-2xl bg-field border border-line px-3 py-2 font-mono text-ink-muted"
                />
              </div>

              <div className="pt-2 border-t border-line space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-ink">Poster Image</span>
                  <label className="btn-monochrome px-3.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                  {STUDIO_IMAGE_GALLERY.map((img) => {
                    const active = selectedPoster.imageUrl === img.url;
                    return (
                      <button
                        key={img.url}
                        type="button"
                        onClick={() =>
                          updateHeroPoster(selectedPoster.id, {
                            imageUrl: img.url,
                          })
                        }
                        className={`rounded-2xl overflow-hidden border aspect-[3/4] cursor-pointer ${
                          active
                            ? "ring-2 ring-crimson border-crimson"
                            : "border-line opacity-80 hover:opacity-100"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={img.url}
                          alt={img.label}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
