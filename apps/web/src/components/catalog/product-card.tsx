"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Eye, Plus, ShoppingBag } from "lucide-react";
import { Product } from "@/lib/types";
import { useMSquare } from "@/context/msquare-store";
import { formatINR, resolveVariantPrice } from "@/lib/pricing-engine";

interface ProductCardProps {
  product: Product;
  onQuickView?: (product: Product) => void;
  index?: number;
}

export function ProductCard({ product, onQuickView }: ProductCardProps) {
  const { priceSchedules, openConfirmAdd } = useMSquare();
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [activeSlide, setActiveSlide] = useState(0);

  const activeVariant =
    product.variants[selectedVariantIdx] ?? product.variants[0];
  const pricing = resolveVariantPrice(
    activeVariant,
    product.id,
    priceSchedules
  );
  const avail = Math.max(
    0,
    activeVariant.stockOnHand - activeVariant.stockReserved
  );

  const galleryImages = (
    product.gallery?.length ? product.gallery : [product.image]
  ).slice(0, 4);

  const discountPct =
    pricing.itemDiscountPaise > 0 && pricing.mrpPaise > 0
      ? Math.round((pricing.itemDiscountPaise / pricing.mrpPaise) * 100)
      : 0;

  const pillText =
    avail === 0
      ? "SOLD OUT"
      : pricing.discountLabel
      ? pricing.discountLabel
      : pricing.isPremiumDiscount
      ? "PREMIUM"
      : product.badge ?? null;
  const mobilePillText =
    avail === 0
      ? "SOLD OUT"
      : discountPct > 0
      ? `SAVE ${discountPct}%`
      : pillText;
  const isRedPill =
    avail > 0 && Boolean(pricing.discountLabel || pricing.isPremiumDiscount);

  const handleMobileGalleryScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    if (el.clientWidth <= 0) return;
    const nextIdx = Math.round(el.scrollLeft / el.clientWidth);
    if (nextIdx !== activeSlide) {
      setActiveSlide(nextIdx);
    }
  };

  return (
    <article className="glass-card msq-product-card p-0 sm:p-2.5 flex flex-col gap-3 sm:gap-2.5 group">
      {/* Bonkers Corner Mobile 2:3 Portrait Card Image + Swipe Gallery | Desktop Glass 3:4 */}
      <div className="relative aspect-[2/3] sm:aspect-[3/4] rounded-md overflow-hidden bg-field">
        {/* Mobile swipeable portrait gallery */}
        {galleryImages.length > 1 ? (
          <div className="sm:hidden relative w-full h-full">
            <div
              onScroll={handleMobileGalleryScroll}
              className="flex w-full h-full overflow-x-auto snap-x snap-mandatory no-scrollbar"
            >
              {galleryImages.map((imgUrl, idx) => (
                <Link
                  key={`${imgUrl.slice(0, 24)}-${idx}`}
                  href={`/product/${product.slug}`}
                  className="relative w-full h-full shrink-0 snap-start block"
                >
                  <Image
                    src={imgUrl}
                    alt={`${product.title} ${idx + 1}`}
                    fill
                    sizes="50vw"
                    className="object-cover msq-photo-soft"
                  />
                </Link>
              ))}
            </div>
            <div className="absolute bottom-0 left-0 right-0 z-10 flex h-[3px] gap-[1px] pointer-events-none">
              {galleryImages.map((_, idx) => (
                <span
                  key={idx}
                  className={`flex-1 transition-colors duration-200 ${
                    idx === activeSlide ? "bg-ink" : "bg-ink/20"
                  }`}
                />
              ))}
            </div>
          </div>
        ) : (
          <Link
            href={`/product/${product.slug}`}
            className="sm:hidden block relative w-full h-full"
          >
            <Image
              src={product.image}
              alt={product.title}
              fill
              sizes="50vw"
              className="object-cover msq-photo-soft"
            />
          </Link>
        )}

        {/* Desktop image */}
        <Link
          href={`/product/${product.slug}`}
          className="hidden sm:block relative w-full h-full"
        >
          <Image
            src={product.image}
            alt={product.title}
            fill
            sizes="(max-width: 1024px) 33vw, 25vw"
            className="object-cover msq-photo-soft group-hover:scale-[1.03]"
          />
        </Link>

        {pillText && (
          <span
            className={`absolute top-2 left-2 sm:top-2.5 sm:left-2.5 z-10 h-[22px] sm:h-auto px-2 sm:px-2.5 sm:py-1 inline-flex items-center rounded-md text-[10px] sm:text-[11px] font-semibold tracking-[0.05em] uppercase pointer-events-none ${
              avail === 0
                ? "bg-neutral-500 text-white"
                : isRedPill
                ? "bg-crimson text-crimson-ink"
                : "bg-dark-card text-dark-card-ink"
            }`}
          >
            <span className="sm:hidden">{mobilePillText}</span>
            <span className="hidden sm:inline">{pillText}</span>
          </span>
        )}

        {/* Mobile minimalist quick-add bag icon top-right (Bonkers Corner icon placement) */}
        <button
          type="button"
          disabled={avail <= 0}
          onClick={() => openConfirmAdd(product.id, activeVariant.id)}
          className="sm:hidden absolute top-2 right-2 z-10 p-1.5 rounded-md bg-field-solid/85 backdrop-blur-md text-ink border border-line active:scale-95 transition-transform cursor-pointer disabled:opacity-40"
          aria-label={`Quick add ${product.title}`}
        >
          <ShoppingBag className="w-4 h-4" />
        </button>

        {/* Desktop hover quick view */}
        {onQuickView && (
          <button
            type="button"
            onClick={() => onQuickView(product)}
            className="hidden sm:inline-flex absolute top-2.5 right-2.5 z-10 p-2 rounded-md bg-white/90 backdrop-blur-md text-[#111215] border border-line opacity-0 group-hover:opacity-100 transition-opacity duration-200 cursor-pointer"
            aria-label={`Quick view ${product.title}`}
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Info Block: Bonkers Corner minimalist editorial on mobile | Quick size/add on desktop */}
      <div className="px-0 sm:px-1 sm:pb-1 flex flex-col gap-1.5 sm:gap-2 flex-1 justify-between">
        <div className="sm:space-y-1.5">
          <Link
            href={`/product/${product.slug}`}
            className="block uppercase sm:normal-case text-[13px] sm:text-sm md:text-base font-medium sm:font-semibold text-ink hover:text-crimson transition-colors leading-[1.35] sm:leading-snug tracking-[0.01em] sm:tracking-normal line-clamp-2 sm:line-clamp-1"
          >
            {product.title}
          </Link>

          {/* Bonkers Corner mobile price row: strikethrough MRP first, red selling price */}
          <div className="mt-1.5 flex sm:hidden items-baseline gap-2.5 leading-none font-mono">
            {pricing.itemDiscountPaise > 0 && (
              <span className="text-[13px] text-ink/45 line-through font-normal">
                {formatINR(pricing.mrpPaise)}
              </span>
            )}
            <span
              className={`text-[14px] font-medium ${
                pricing.itemDiscountPaise > 0 ? "text-crimson" : "text-ink"
              }`}
            >
              {formatINR(pricing.effectiveUnitPricePaise)}
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-1 overflow-x-auto no-scrollbar">
            {product.variants.map((variant, idx) => {
              const vAvail = Math.max(
                0,
                variant.stockOnHand - variant.stockReserved
              );
              const selected = idx === selectedVariantIdx;
              const hasDuplicateSize =
                product.variants.filter((v) => v.sizeLabel === variant.sizeLabel)
                  .length > 1;
              const chipLabel = hasDuplicateSize
                ? `${variant.sizeLabel} · ${variant.colorName.split(" ")[0]}`
                : variant.sizeLabel;
              return (
                <button
                  key={variant.id}
                  type="button"
                  disabled={vAvail === 0}
                  onClick={() => setSelectedVariantIdx(idx)}
                  className={`shrink-0 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded text-[11px] sm:text-xs font-mono font-semibold border transition-colors cursor-pointer ${
                    selected
                      ? "bg-accent text-accent-ink border-transparent"
                      : "bg-field text-ink-soft border-line hover:border-line-strong"
                  } disabled:opacity-35 disabled:line-through`}
                >
                  {chipLabel}
                </button>
              );
            })}
          </div>
        </div>

        <div className="hidden sm:flex items-center justify-between gap-1.5 pt-0.5">
          <div className="flex flex-wrap items-baseline gap-1 sm:gap-1.5 min-w-0">
            <span className="text-sm sm:text-base font-mono font-bold text-ink">
              {formatINR(pricing.effectiveUnitPricePaise)}
            </span>
            {pricing.itemDiscountPaise > 0 && (
              <span className="text-[11px] sm:text-xs font-mono text-ink-muted line-through">
                {formatINR(pricing.mrpPaise)}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => openConfirmAdd(product.id, activeVariant.id)}
            disabled={avail <= 0}
            className="btn-crimson shrink-0 px-2.5 py-1.5 sm:px-3.5 text-[11px] sm:text-xs font-semibold flex items-center gap-0.5 sm:gap-1 cursor-pointer disabled:opacity-40"
          >
            <Plus className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            <span>Add</span>
          </button>
        </div>
      </div>
    </article>
  );
}
