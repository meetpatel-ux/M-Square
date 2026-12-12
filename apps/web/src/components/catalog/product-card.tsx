"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Eye, Plus } from "lucide-react";
import { Product } from "@/lib/types";
import { useMSquare } from "@/context/msquare-store";
import { formatINR, resolveVariantPrice } from "@/lib/pricing-engine";

interface ProductCardProps {
  product: Product;
  onQuickView?: (product: Product) => void;
  index?: number;
}

export function ProductCard({
  product,
  onQuickView,
}: ProductCardProps) {
  const { priceSchedules, openConfirmAdd } = useMSquare();
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);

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

  const pillText = pricing.discountLabel
    ? pricing.discountLabel
    : pricing.isPremiumDiscount
    ? "PREMIUM"
    : product.badge ?? null;
  const isRedPill = Boolean(pricing.discountLabel || pricing.isPremiumDiscount);

  return (
    <article className="glass-card p-2.5 flex flex-col gap-3 group">
      {/* Image Container */}
      <div className="relative aspect-[3/4] rounded-md overflow-hidden bg-field">
        <Link
          href={`/product/${product.slug}`}
          className="block relative w-full h-full"
        >
          <Image
            src={product.image}
            alt={product.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover msq-photo-soft"
          />
        </Link>

        {pillText && (
          <span
            className={`absolute top-2.5 left-2.5 px-2.5 py-1 rounded text-[11px] font-semibold tracking-wider uppercase pointer-events-none ${
              isRedPill
                ? "bg-crimson text-crimson-ink"
                : "bg-dark-card text-dark-card-ink"
            }`}
          >
            {pillText}
          </span>
        )}

        {onQuickView && (
          <button
            type="button"
            onClick={() => onQuickView(product)}
            className="absolute top-2.5 right-2.5 p-2 rounded-md bg-white text-[#111215] border border-line opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-150 cursor-pointer"
            aria-label={`Quick view ${product.title}`}
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Title, Sizes, Price & Add */}
      <div className="px-1 pb-1 flex flex-col gap-2.5">
        <Link
          href={`/product/${product.slug}`}
          className="text-base font-semibold text-ink hover:text-crimson transition-colors leading-snug line-clamp-1"
        >
          {product.title}
        </Link>

        <div className="flex flex-wrap items-center gap-1">
          {product.variants.map((variant, idx) => {
            const vAvail = Math.max(
              0,
              variant.stockOnHand - variant.stockReserved
            );
            const selected = idx === selectedVariantIdx;
            return (
              <button
                key={variant.id}
                type="button"
                disabled={vAvail === 0}
                onClick={() => setSelectedVariantIdx(idx)}
                className={`px-2.5 py-1 rounded text-xs font-mono font-semibold border transition-colors cursor-pointer ${
                  selected
                    ? "bg-accent text-accent-ink border-transparent"
                    : "bg-field text-ink-soft border-line hover:border-line-strong"
                } disabled:opacity-35 disabled:line-through`}
              >
                {variant.sizeLabel}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <div className="flex items-baseline gap-2">
            <span className="text-base font-mono font-bold text-ink">
              {formatINR(pricing.effectiveUnitPricePaise)}
            </span>
            {pricing.itemDiscountPaise > 0 && (
              <span className="text-xs font-mono text-ink-muted line-through">
                {formatINR(pricing.mrpPaise)}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => openConfirmAdd(product.id, activeVariant.id)}
            disabled={avail <= 0}
            className="btn-crimson px-3.5 py-1.5 text-xs font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-40"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </div>
      </div>
    </article>
  );
}
