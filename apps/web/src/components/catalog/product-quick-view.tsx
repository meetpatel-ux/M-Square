"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Check, Store, Truck, X } from "lucide-react";
import { Product } from "@/lib/types";
import { useMSquare } from "@/context/msquare-store";
import { formatINR, resolveVariantPrice } from "@/lib/pricing-engine";

interface ProductQuickViewProps {
  product: Product | null;
  onClose: () => void;
}

export function ProductQuickView({ product, onClose }: ProductQuickViewProps) {
  const { priceSchedules, openConfirmAdd } = useMSquare();
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  if (!product) return null;

  const gallery = (product.gallery?.length ? product.gallery : [product.image]).slice(0, 4);
  const currentImage = gallery[activeImageIdx] ?? gallery[0] ?? product.image;
  const variant = product.variants[selectedIdx] ?? product.variants[0];
  const pricing = resolveVariantPrice(variant, product.id, priceSchedules);
  const avail = Math.max(0, variant.stockOnHand - variant.stockReserved);

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-backdrop backdrop-blur-md"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 10 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 w-full max-w-2xl glass-drawer rounded-[32px] border border-line-strong overflow-hidden grid grid-cols-1 md:grid-cols-2 max-h-[88vh]"
        >
          <div className="relative bg-field aspect-[4/5] md:aspect-auto flex flex-col">
            <div className="relative flex-1 min-h-[260px] overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={currentImage}
                alt={product.title}
                className="w-full h-full object-cover"
              />
              {pricing.isPremiumDiscount && (
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-crimson text-crimson-ink text-[10px] font-semibold">
                  Premium · No Coupon
                </span>
              )}
            </div>
            {gallery.length > 1 && (
              <div className="p-2.5 flex items-center gap-2 bg-void/70 backdrop-blur-md border-t border-line overflow-x-auto">
                {gallery.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl.slice(0, 24)}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`w-12 h-14 rounded-xl overflow-hidden border shrink-0 cursor-pointer transition-all ${
                      idx === (activeImageIdx < gallery.length ? activeImageIdx : 0)
                        ? "border-crimson ring-2 ring-crimson/40"
                        : "border-line opacity-70 hover:opacity-100"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imgUrl}
                      alt={`${product.title} view ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="p-6 overflow-y-auto space-y-4 text-ink flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-mono text-ink-muted">
                    {product.fitType} · {product.gsmOrWeight}
                  </p>
                  <h2 className="text-xl font-semibold text-ink mt-0.5">
                    {product.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="glass-pill p-2 rounded-full text-ink-soft hover:text-ink cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-baseline gap-2.5">
                <span className="text-2xl font-mono font-bold text-ink">
                  {formatINR(pricing.effectiveUnitPricePaise)}
                </span>
                {pricing.itemDiscountPaise > 0 && (
                  <>
                    <span className="text-sm font-mono text-ink-muted line-through">
                      {formatINR(pricing.mrpPaise)}
                    </span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-crimson text-crimson-ink">
                      {pricing.discountLabel}
                    </span>
                  </>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm text-ink-muted">
                  <span>Size</span>
                  <span className="font-mono">{avail} in Chikhli</span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {product.variants.map((v, idx) => {
                    const vAvail = Math.max(0, v.stockOnHand - v.stockReserved);
                    const active = idx === selectedIdx;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        disabled={vAvail === 0}
                        onClick={() => setSelectedIdx(idx)}
                        className={`px-4 py-2 rounded-full border text-sm font-mono flex items-center gap-1.5 cursor-pointer ${
                          active
                            ? "bg-accent text-accent-ink border-transparent font-semibold"
                            : "bg-field text-ink-soft border-line hover:border-line-strong"
                        } disabled:opacity-40`}
                      >
                        <span>{v.sizeLabel}</span>
                        {active && <Check className="w-3.5 h-3.5" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs text-ink-soft">
                <div className="glass-surface rounded-2xl p-3 flex items-center gap-2">
                  <Store className="w-4 h-4 text-ink" />
                  <span>Pickup ₹0</span>
                </div>
                <div className="glass-surface rounded-2xl p-3 flex items-center gap-2">
                  <Truck className="w-4 h-4 text-crimson" />
                  <span>24–48h Delivery</span>
                </div>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                disabled={avail === 0}
                onClick={() => {
                  onClose();
                  openConfirmAdd(product.id, variant.id);
                }}
                className="btn-crimson flex-1 py-3 rounded-full text-sm font-semibold cursor-pointer disabled:opacity-40"
              >
                Add · {formatINR(pricing.effectiveUnitPricePaise)}
              </button>
              <Link
                href={`/product/${product.slug}`}
                onClick={onClose}
                className="btn-glass px-4 py-3 rounded-full text-sm font-medium flex items-center gap-1"
              >
                <span>Details</span>
                <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
