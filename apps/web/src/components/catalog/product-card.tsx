"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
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
  index = 0,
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
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{
        duration: 0.45,
        delay: Math.min(index * 0.04, 0.2),
        ease: [0.22, 1, 0.36, 1],
      }}
      className="glass-card rounded-[26px] p-2.5 flex flex-col gap-3 group"
    >
      {/* Rounded Squircle Image */}
      <div className="relative aspect-[3/4] rounded-[20px] overflow-hidden bg-field">
        <Link
          href={`/product/${product.slug}`}
          className="block relative w-full h-full"
        >
          <Image
            src={product.image}
            alt={product.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover msq-photo-soft group-hover:scale-[1.03]"
          />
        </Link>

        {pillText && (
          <span
            className={`absolute top-2.5 left-2.5 px-3 py-1 rounded-full text-xs font-semibold tracking-wide uppercase pointer-events-none ${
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
            className="absolute top-2.5 right-2.5 p-2 rounded-full bg-white/85 text-[#121316] shadow-sm opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-250 cursor-pointer"
            aria-label={`Quick view ${product.title}`}
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Title, Always-Visible Easy Size Pills, Price & Confirm Add Trigger */}
      <div className="px-1.5 pb-1.5 flex flex-col gap-2.5">
        <Link
          href={`/product/${product.slug}`}
          className="text-base font-semibold text-ink hover:text-crimson transition-colors leading-snug line-clamp-1"
        >
          {product.title}
        </Link>

        {/* Always-Visible Easy Size Selection Directly on Card */}
        <div className="flex flex-wrap items-center gap-1.5">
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
                className={`px-2.5 py-1 rounded-full text-xs font-mono font-semibold border transition-all cursor-pointer ${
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
            className="btn-crimson px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-40"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </div>
      </div>
    </motion.article>
  );
}
