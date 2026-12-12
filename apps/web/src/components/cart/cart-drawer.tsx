"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  Store,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { useMSquare } from "@/context/msquare-store";
import { formatINR, FREE_DELIVERY_THRESHOLD_PAISE } from "@/lib/pricing-engine";
import { NAVSARI_VALSAD_LOCATIONS } from "@/lib/seed-data";

export function CartDrawer() {
  const {
    cartOpen,
    setCartOpen,
    quote,
    fulfillmentMode,
    setFulfillmentMode,
    selectedLocation,
    setSelectedLocationId,
    appliedCouponCode,
    applyCoupon,
    updateCartQty,
    removeFromCart,
    coupons,
    freeAbovePaise,
  } = useMSquare();

  const [couponInput, setCouponInput] = useState(appliedCouponCode ?? "");

  const progressPct = Math.min(
    100,
    Math.round(
      (quote.merchandiseNetSubtotalPaise /
        (freeAbovePaise || FREE_DELIVERY_THRESHOLD_PAISE)) *
        100
    )
  );

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    applyCoupon(couponInput.trim() || null);
  };

  return (
    <AnimatePresence>
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={() => setCartOpen(false)}
            className="fixed inset-0 bg-backdrop backdrop-blur-md"
          />

          {/* Whole-Screen Mobile / Spacious Centered Glass Bag Popup */}
          <motion.aside
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 310, damping: 32 }}
            className="relative z-10 w-full h-full sm:h-auto sm:max-h-[92vh] sm:max-w-3xl glass-drawer sm:rounded-[34px] border border-line-strong flex flex-col text-ink overflow-hidden"
          >
            {/* Header */}
            <div className="px-6 py-5 border-b border-line flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-ink" />
                <h2 className="text-xl font-semibold">Your Bag</h2>
                <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-crimson text-crimson-ink font-semibold">
                  {quote.lines.reduce((s, l) => s + l.cartItem.quantity, 0)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="glass-pill p-2.5 rounded-full text-ink-soft hover:text-ink cursor-pointer"
                aria-label="Close bag"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              {/* Left: Cart Lines */}
              <div className="md:col-span-7 space-y-3">
                {quote.lines.length === 0 ? (
                  <div className="py-16 text-center space-y-3 glass-surface rounded-3xl p-6">
                    <p className="text-base text-ink-muted">
                      Your bag is empty.
                    </p>
                    <button
                      type="button"
                      onClick={() => setCartOpen(false)}
                      className="btn-monochrome px-6 py-2.5 rounded-full text-sm font-semibold cursor-pointer"
                    >
                      Shop Men
                    </button>
                  </div>
                ) : (
                  quote.lines.map((line) => (
                    <div
                      key={line.variant.id}
                      className="glass-surface rounded-3xl p-3.5 flex gap-3.5"
                    >
                      <Image
                        src={line.product.image}
                        alt={line.product.title}
                        width={80}
                        height={96}
                        className="w-20 h-24 object-cover rounded-2xl border border-line shrink-0"
                      />
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="text-base font-semibold text-ink truncate">
                              {line.product.title}
                            </h3>
                            <p className="text-xs text-ink-muted">
                              Size {line.variant.sizeLabel} ·{" "}
                              {line.variant.colorName}
                            </p>
                            {line.pricing.isPremiumDiscount && (
                              <span className="mt-1 inline-block px-2.5 py-0.5 rounded-full bg-crimson-soft text-crimson text-xs font-semibold">
                                No Coupon
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFromCart(line.variant.id)}
                            className="text-ink-muted hover:text-crimson cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="flex items-center justify-between pt-2">
                          <div className="flex items-center gap-1 bg-field rounded-full px-1.5 py-0.5 border border-line">
                            <button
                              type="button"
                              onClick={() =>
                                updateCartQty(
                                  line.variant.id,
                                  line.cartItem.quantity - 1
                                )
                              }
                              className="p-1 text-ink-soft hover:text-ink cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-2.5 text-sm font-mono text-ink">
                              {line.cartItem.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateCartQty(
                                  line.variant.id,
                                  line.cartItem.quantity + 1
                                )
                              }
                              className="p-1 text-ink-soft hover:text-ink cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <span className="text-base font-mono font-bold text-ink">
                            {formatINR(line.lineFinalTotalPaise)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Right: Fulfillment, Coupon & Confirm Checkout */}
              <div className="md:col-span-5 space-y-4">
                <div className="glass-surface rounded-3xl p-4 space-y-3">
                  <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-field border border-line">
                    <button
                      type="button"
                      onClick={() => setFulfillmentMode("LOCAL_DELIVERY")}
                      className={`py-2 rounded-full text-sm font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        fulfillmentMode === "LOCAL_DELIVERY"
                          ? "bg-accent text-accent-ink font-semibold"
                          : "text-ink-soft"
                      }`}
                    >
                      <Truck className="w-4 h-4" />
                      <span>Delivery</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFulfillmentMode("WAREHOUSE_PICKUP")}
                      className={`py-2 rounded-full text-sm font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        fulfillmentMode === "WAREHOUSE_PICKUP"
                          ? "bg-accent text-accent-ink font-semibold"
                          : "text-ink-soft"
                      }`}
                    >
                      <Store className="w-4 h-4" />
                      <span>Chikhli ₹0</span>
                    </button>
                  </div>

                  {fulfillmentMode === "LOCAL_DELIVERY" ? (
                    <div className="space-y-2.5">
                      <select
                        value={selectedLocation.id}
                        onChange={(e) => setSelectedLocationId(e.target.value)}
                        className="w-full rounded-2xl bg-field-solid border border-line-strong px-3.5 py-2.5 text-sm text-ink focus:outline-none"
                      >
                        {NAVSARI_VALSAD_LOCATIONS.map((loc) => (
                          <option key={loc.id} value={loc.id}>
                            {loc.name} · {loc.distanceKm} km
                          </option>
                        ))}
                      </select>

                      <div>
                        <div className="flex justify-between text-xs mb-1.5">
                          <span className="text-ink-soft">
                            {quote.isFreeDeliveryByThreshold
                              ? "Free Delivery Unlocked"
                              : `Add ${formatINR(
                                  quote.amountNeededForFreePaise
                                )} for free delivery`}
                          </span>
                          <span className="font-mono text-ink-muted">
                            {progressPct}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-field overflow-hidden">
                          <motion.div
                            initial={false}
                            animate={{ width: `${progressPct}%` }}
                            transition={{
                              duration: 0.4,
                              ease: [0.22, 1, 0.36, 1],
                            }}
                            className="h-full bg-crimson rounded-full"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-ink-soft text-center">
                      Pick up free at Chikhli HQ · 10 AM – 8 PM
                    </p>
                  )}
                </div>

                {quote.lines.length > 0 && (
                  <div className="glass-surface rounded-3xl p-4 space-y-2.5">
                    <form onSubmit={handleApplyCoupon} className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) =>
                          setCouponInput(e.target.value.toUpperCase())
                        }
                        placeholder="Coupon code"
                        className="flex-1 rounded-full bg-field border border-line px-4 py-2 text-sm font-mono text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink"
                      />
                      <button
                        type="submit"
                        className="btn-monochrome px-4 py-2 rounded-full text-sm font-semibold cursor-pointer"
                      >
                        Apply
                      </button>
                    </form>

                    <div className="flex flex-wrap gap-1.5">
                      {coupons
                        .filter((c) => c.isActive)
                        .map((c) => (
                          <button
                            key={c.code}
                            type="button"
                            onClick={() => {
                              setCouponInput(c.code);
                              applyCoupon(c.code);
                            }}
                            className="text-xs font-mono px-3 py-1 rounded-full bg-field border border-line text-ink-soft hover:text-ink cursor-pointer"
                          >
                            {c.code}
                          </button>
                        ))}
                      {appliedCouponCode && (
                        <button
                          type="button"
                          onClick={() => {
                            setCouponInput("");
                            applyCoupon(null);
                          }}
                          className="text-xs font-mono px-2 py-1 text-crimson underline cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>

                    {quote.couponMessage && (
                      <p className="text-xs text-ink flex items-start gap-1.5">
                        <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-ink" />
                        <span>{quote.couponMessage}</span>
                      </p>
                    )}

                    {quote.couponRejectedReason && (
                      <p className="text-xs text-crimson flex items-start gap-1.5">
                        <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                        <span>{quote.couponRejectedReason}</span>
                      </p>
                    )}
                  </div>
                )}

                {quote.lines.length > 0 && (
                  <div className="glass-surface rounded-3xl p-4 space-y-3">
                    <div className="space-y-1.5 text-sm">
                      <div className="flex justify-between text-ink-muted">
                        <span>Items</span>
                        <span className="font-mono">
                          {formatINR(quote.afterItemDiscountSubtotalPaise)}
                        </span>
                      </div>
                      {quote.couponDiscountTotalPaise > 0 && (
                        <div className="flex justify-between text-crimson">
                          <span>Coupon</span>
                          <span className="font-mono">
                            −{formatINR(quote.couponDiscountTotalPaise)}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between text-ink-soft">
                        <span>
                          {fulfillmentMode === "WAREHOUSE_PICKUP"
                            ? "Pickup"
                            : `Delivery (${selectedLocation.distanceKm} km)`}
                        </span>
                        <span className="font-mono text-ink">
                          {quote.deliveryFeePaise === 0
                            ? "FREE"
                            : formatINR(quote.deliveryFeePaise)}
                        </span>
                      </div>
                      <div className="pt-2 border-t border-line flex justify-between text-lg font-semibold text-ink">
                        <span>Total</span>
                        <span className="font-mono">
                          {formatINR(quote.grandTotalPaise)}
                        </span>
                      </div>
                    </div>

                    <Link
                      href="/checkout"
                      onClick={() => setCartOpen(false)}
                      className="btn-crimson w-full py-3.5 rounded-full text-sm font-semibold flex items-center justify-center gap-2"
                    >
                      <span>Confirm &amp; Checkout</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
