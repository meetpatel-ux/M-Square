"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Check, MapPin, Ruler, Store, Truck } from "lucide-react";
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
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-6 space-y-6 w-full">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Image Gallery (up to 4 photos) */}
        <div className="lg:col-span-6 space-y-3">
          <div className="glass-surface overflow-hidden aspect-[3/4] relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={currentImage}
              alt={product.title}
              className="w-full h-full object-cover"
            />
            {pricing.isPremiumDiscount && (
              <span className="absolute top-4 left-4 px-3 py-1 bg-crimson text-crimson-ink text-[11px] font-semibold uppercase tracking-wider rounded">
                Premium Offer · No Coupon
              </span>
            )}
          </div>
          {gallery.length > 1 && (
            <div className="grid grid-cols-4 gap-2.5">
              {gallery.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl.slice(0, 24)}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`aspect-square overflow-hidden border cursor-pointer ${
                    idx === (activeImageIdx < gallery.length ? activeImageIdx : 0)
                      ? "border-crimson ring-1 ring-crimson"
                      : "border-line opacity-75 hover:opacity-100"
                  } rounded-md`}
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

        {/* Clean Info Sheet */}
        <div className="lg:col-span-6 space-y-5">
          <div>
            <p className="text-sm font-mono text-ink-muted">
              {product.fitType} · {product.gsmOrWeight} · {activeVariant.sku}
            </p>
            <h1 className="text-3xl sm:text-4xl font-semibold text-ink mt-1">
              {product.title}
            </h1>
            <p className="text-sm text-ink-soft mt-1">{product.subtitle}</p>
          </div>

          <div className="glass-surface p-4 flex items-center justify-between">
            <div className="flex items-baseline gap-2.5">
              <span className="text-3xl font-mono font-bold text-ink">
                {formatINR(pricing.effectiveUnitPricePaise)}
              </span>
              {pricing.itemDiscountPaise > 0 && (
                <span className="text-sm font-mono text-ink-muted line-through">
                  {formatINR(pricing.mrpPaise)}
                </span>
              )}
            </div>
            {pricing.discountLabel && (
              <span className="px-3 py-1 bg-crimson text-crimson-ink text-xs font-semibold rounded">
                {pricing.discountLabel}
              </span>
            )}
          </div>

          {/* Size Selection */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm text-ink-muted">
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
                    className={`px-4 py-2.5 border text-sm font-medium flex items-center gap-2 cursor-pointer ${
                      active
                        ? "bg-accent text-accent-ink border-transparent font-semibold"
                        : "glass-pill text-ink-soft"
                    } disabled:opacity-40`}
                  >
                    <span
                      className="w-3 h-3 border border-line-strong"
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

          <button
            type="button"
            disabled={availableStock === 0}
            onClick={() => openConfirmAdd(product.id, activeVariant.id)}
            className="btn-crimson w-full py-4 text-sm font-semibold tracking-wide cursor-pointer disabled:opacity-40"
          >
            {availableStock === 0
              ? "Out of Stock"
              : `Add to Bag · ${formatINR(pricing.effectiveUnitPricePaise)}`}
          </button>

          {/* Compact Delivery & Size Card */}
          <div className="glass-surface p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium text-ink">
              <MapPin className="w-4 h-4 text-crimson" />
              <span>Delivery Check</span>
            </div>

            <select
              value={selectedLocation.id}
              onChange={(e) => setSelectedLocationId(e.target.value)}
              className="w-full bg-field-solid border border-line px-3.5 py-2.5 text-sm text-ink rounded-md"
            >
              {NAVSARI_VALSAD_LOCATIONS.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name} ({loc.district}) · {loc.distanceKm} km
                </option>
              ))}
            </select>

            <div className="grid grid-cols-2 gap-2.5 text-sm">
              <div className="bg-field border border-line p-3.5 flex items-center gap-2.5 rounded-md">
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
              <div className="bg-dark-card text-dark-card-ink p-3.5 flex items-center gap-2.5 rounded-md">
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

          <div className="glass-surface p-5 space-y-3">
            <div className="flex items-center gap-1.5 text-sm font-medium text-ink">
              <Ruler className="w-4 h-4" />
              <span>Size Guide</span>
            </div>
            <div className="divide-y divide-line text-sm font-mono">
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
  );
}
