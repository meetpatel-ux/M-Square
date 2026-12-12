"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Check, MapPin, Ruler, ShoppingBag, Store, Truck } from "lucide-react";
import { useMSquare } from "@/context/msquare-store";
import {
  calculateDeliveryFee,
  formatINR,
  resolveVariantPrice,
} from "@/lib/pricing-engine";
import { NAVSARI_VALSAD_LOCATIONS } from "@/lib/catalog-constants";

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const {
    products,
    priceSchedules,
    openConfirmAdd,
    deliverySlabs,
    freeAbovePaise,
    selectedLocation,
    setSelectedLocationId,
    cartCount,
    setCartOpen,
  } = useMSquare();

  const product = products.find((p) => p.slug === params?.slug);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  if (!product) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-xl font-semibold text-ink">Product not found</h1>
        <Link
          href="/shop/men"
          className="btn-monochrome inline-flex px-5 py-2.5 text-xs font-semibold"
        >
          Back to Men
        </Link>
      </div>
    );
  }

  const activeVariant =
    product.variants[selectedVariantIdx] ?? product.variants[0];
  const pricing = resolveVariantPrice(
    activeVariant,
    product.id,
    priceSchedules
  );
  const availableStock = Math.max(
    0,
    activeVariant.stockOnHand - activeVariant.stockReserved
  );
  const deliveryEstimate = calculateDeliveryFee(
    "LOCAL_DELIVERY",
    pricing.effectiveUnitPricePaise,
    selectedLocation.distanceKm,
    deliverySlabs,
    freeAbovePaise
  );

  const gallery = (
    product.gallery && product.gallery.length > 0
      ? product.gallery
      : [product.image]
  ).slice(0, 4);
  const currentImage = gallery[activeImageIdx] ?? gallery[0] ?? product.image;

  return (
    <>
      <div className="max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6 pb-24 lg:pb-8 space-y-6 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Image Gallery (up to 4 photos) */}
          <div className="lg:col-span-6 space-y-2.5">
            <div className="glass-surface rounded-lg overflow-hidden aspect-[4/5] sm:aspect-[3/4] relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={currentImage}
                alt={product.title}
                className="w-full h-full object-cover"
              />
              {pricing.isPremiumDiscount && (
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded bg-crimson text-crimson-ink text-[11px] font-semibold uppercase tracking-wider">
                  Premium Offer · No Coupon
                </span>
              )}
            </div>
            {gallery.length > 1 && (
              <div className="flex overflow-x-auto gap-2 no-scrollbar sm:grid sm:grid-cols-4 sm:gap-2.5">
                {gallery.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl.slice(0, 24)}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`shrink-0 w-18 sm:w-auto aspect-square rounded-md overflow-hidden border cursor-pointer ${
                      idx ===
                      (activeImageIdx < gallery.length ? activeImageIdx : 0)
                        ? "border-crimson ring-1 ring-crimson"
                        : "border-line opacity-75 hover:opacity-100"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imgUrl}
                      alt={`${product.title} photo ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info Sheet */}
          <div className="lg:col-span-6 space-y-4 sm:space-y-5">
            <div>
              <p className="text-xs sm:text-sm font-mono text-ink-muted">
                {product.fitType} · {product.gsmOrWeight} · {activeVariant.sku}
              </p>
              <h1 className="text-2xl sm:text-4xl font-semibold text-ink mt-1">
                {product.title}
              </h1>
              <p className="text-sm text-ink-soft mt-1">{product.subtitle}</p>
            </div>

            <div className="glass-surface p-4 flex items-center justify-between">
              <div className="flex items-baseline gap-2.5">
                <span className="text-2xl sm:text-3xl font-mono font-bold text-ink">
                  {formatINR(pricing.effectiveUnitPricePaise)}
                </span>
                {pricing.itemDiscountPaise > 0 && (
                  <span className="text-sm font-mono text-ink-muted line-through">
                    {formatINR(pricing.mrpPaise)}
                  </span>
                )}
              </div>
              {pricing.discountLabel && (
                <span className="px-3 py-1 rounded bg-crimson text-crimson-ink text-xs font-semibold">
                  {pricing.discountLabel}
                </span>
              )}
            </div>

            {/* Size Selection */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs sm:text-sm text-ink-muted">
                <span>Size &amp; Color</span>
                <span className="font-mono">{availableStock} at Chikhli</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((variant, idx) => {
                  const avail = Math.max(
                    0,
                    variant.stockOnHand - variant.stockReserved
                  );
                  const active = idx === selectedVariantIdx;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      disabled={avail === 0}
                      onClick={() => setSelectedVariantIdx(idx)}
                      className={`px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-md border text-xs sm:text-sm font-medium flex items-center gap-2 cursor-pointer ${
                        active
                          ? "bg-accent text-accent-ink border-transparent font-semibold"
                          : "glass-pill text-ink-soft"
                      } disabled:opacity-40`}
                    >
                      <span
                        className="w-3 h-3 rounded-sm border border-line-strong"
                        style={{ backgroundColor: variant.colorHex }}
                      />
                      <span>
                        {variant.sizeLabel} · {variant.colorName}
                      </span>
                      {active && <Check className="w-4 h-4" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Desktop Add to Bag */}
            <button
              type="button"
              disabled={availableStock === 0}
              onClick={() => openConfirmAdd(product.id, activeVariant.id)}
              className="hidden lg:block btn-crimson w-full py-4 text-sm font-semibold tracking-wide cursor-pointer disabled:opacity-40"
            >
              {availableStock === 0
                ? "Out of Stock"
                : `Add to Bag · ${formatINR(pricing.effectiveUnitPricePaise)}`}
            </button>

            {/* Compact Delivery & Size Card */}
            <div className="glass-surface p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-medium text-ink">
                <MapPin className="w-4 h-4 text-crimson" />
                <span>Delivery Check</span>
              </div>

              <select
                value={selectedLocation.id}
                onChange={(e) => setSelectedLocationId(e.target.value)}
                className="w-full rounded-md bg-field-solid border border-line px-3.5 py-2.5 text-sm text-ink"
              >
                {NAVSARI_VALSAD_LOCATIONS.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name} ({loc.district}) · {loc.distanceKm} km
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-2 gap-2.5 text-sm">
                <div className="rounded-md bg-field border border-line p-3.5 flex items-center gap-2.5">
                  <Truck className="w-5 h-5 text-crimson shrink-0" />
                  <div>
                    <div className="font-semibold text-ink">
                      {deliveryEstimate.feePaise === 0
                        ? "FREE"
                        : formatINR(deliveryEstimate.feePaise)}
                    </div>
                    <div className="text-xs text-ink-muted">24–48h Home</div>
                  </div>
                </div>
                <div className="rounded-md bg-dark-card text-dark-card-ink p-3.5 flex items-center gap-2.5">
                  <Store className="w-5 h-5 shrink-0" />
                  <div>
                    <div className="font-semibold">₹0</div>
                    <div className="text-xs text-dark-card-muted">
                      Chikhli Pickup
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="glass-surface p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-1.5 text-sm font-medium text-ink">
                <Ruler className="w-4 h-4" />
                <span>Size Guide</span>
              </div>
              <div className="divide-y divide-line text-xs sm:text-sm font-mono">
                {product.sizeChart.map((row) => (
                  <div
                    key={row.size}
                    className="py-2.5 flex items-center justify-between text-ink-soft"
                  >
                    <span className="font-semibold text-ink">{row.size}</span>
                    <span>{row.chestOrWaist}</span>
                    <span className="text-ink-muted">{row.lengthOrInseam}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Flipkart / Amazon-Style Sticky Mobile Add-to-Bag Bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 px-2.5 pb-2.5 pt-1 pointer-events-none">
        <div className="glass-nav pointer-events-auto px-3 py-2.5 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label="Open Bag"
            className="relative glass-pill p-2.5 text-ink cursor-pointer shrink-0"
          >
            <ShoppingBag className="w-5 h-5" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded bg-crimson text-crimson-ink text-[10px] font-mono font-bold flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </button>

          <div className="min-w-0 pr-1">
            <div className="text-base font-mono font-bold text-ink leading-tight">
              {formatINR(pricing.effectiveUnitPricePaise)}
            </div>
            <div className="text-[11px] text-ink-muted truncate">
              Size {activeVariant.sizeLabel} · {availableStock} left
            </div>
          </div>

          <button
            type="button"
            disabled={availableStock === 0}
            onClick={() => openConfirmAdd(product.id, activeVariant.id)}
            className="btn-crimson flex-1 py-3 text-sm font-semibold cursor-pointer disabled:opacity-40"
          >
            {availableStock === 0 ? "Out of Stock" : "Add to Bag"}
          </button>
        </div>
      </div>
    </>
  );
}
