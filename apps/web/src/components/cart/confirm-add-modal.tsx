"use client";

import React, { useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  X,
} from "lucide-react";
import { useMSquare } from "@/context/msquare-store";
import { formatINR, resolveVariantPrice } from "@/lib/pricing-engine";

export function ConfirmAddModal() {
  const {
    confirmAddModal,
    closeConfirmAdd,
    products,
    priceSchedules,
    addToCart,
    setCartOpen,
  } = useMSquare();

  const [overrideVariantId, setOverrideVariantId] = useState<string | null>(
    null
  );
  const [quantity, setQuantity] = useState(1);
  const [confirmed, setConfirmed] = useState(false);

  const product = confirmAddModal
    ? products.find((p) => p.id === confirmAddModal.productId)
    : null;

  const activeVariant = product
    ? product.variants.find(
        (v) => v.id === (overrideVariantId ?? confirmAddModal?.variantId)
      ) ?? product.variants[0]
    : null;

  const handleClose = () => {
    setOverrideVariantId(null);
    setQuantity(1);
    setConfirmed(false);
    closeConfirmAdd();
  };

  const avail =
    activeVariant !== null
      ? Math.max(0, activeVariant.stockOnHand - activeVariant.stockReserved)
      : 0;
  const pricing =
    product && activeVariant
      ? resolveVariantPrice(activeVariant, product.id, priceSchedules)
      : null;
  const totalForQty = pricing ? pricing.effectiveUnitPricePaise * quantity : 0;

  const handleConfirmAdd = () => {
    if (!product || !activeVariant || avail <= 0) return;
    addToCart(product.id, activeVariant.id, quantity, false);
    setConfirmed(true);
  };

  return (
    <AnimatePresence>
      {confirmAddModal && product && activeVariant && pricing && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={handleClose}
            className="fixed inset-0 bg-backdrop backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.985 }}
            transition={{ type: "spring", stiffness: 360, damping: 34 }}
            className="relative z-10 w-full max-h-[90dvh] sm:h-auto sm:max-w-xl glass-drawer rounded-t-lg sm:rounded-lg border border-line-strong p-5 sm:p-7 flex flex-col justify-between gap-5 overflow-y-auto text-ink"
          >
        {!confirmed ? (
          <>
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-ink">
                  Confirm Item &amp; Size
                </h2>
                <button
                  type="button"
                  onClick={handleClose}
                  className="glass-pill p-2 text-ink-soft hover:text-ink cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex gap-4 items-center glass-surface p-3.5">
                <Image
                  src={product.image}
                  alt={product.title}
                  width={84}
                  height={100}
                  className="w-20 h-24 object-cover border border-line shrink-0 rounded-md"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <h3 className="text-base font-semibold text-ink truncate">
                    {product.title}
                  </h3>
                  <p className="text-xs text-ink-muted">
                    {activeVariant.colorName} · {avail} in Chikhli
                  </p>
                  <div className="flex items-baseline gap-2 pt-0.5">
                    <span className="text-lg font-mono font-bold text-ink">
                      {formatINR(pricing.effectiveUnitPricePaise)}
                    </span>
                    {pricing.itemDiscountPaise > 0 && (
                      <span className="text-xs font-mono text-ink-muted line-through">
                        {formatINR(pricing.mrpPaise)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-sm font-medium text-ink">
                  Select Size
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {product.variants.map((v) => {
                    const vAvail = Math.max(
                      0,
                      v.stockOnHand - v.stockReserved
                    );
                    const isSelected = v.id === activeVariant.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        disabled={vAvail === 0}
                        onClick={() => setOverrideVariantId(v.id)}
                        className={`px-4 py-2 text-sm font-mono font-semibold border flex items-center gap-1.5 cursor-pointer ${
                          isSelected
                            ? "bg-accent text-accent-ink border-transparent"
                            : "bg-field text-ink-soft border-line hover:border-line-strong"
                        } disabled:opacity-35 rounded-md`}
                      >
                        <span>{v.sizeLabel}</span>
                        {isSelected && <Check className="w-3.5 h-3.5" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between glass-surface px-4 py-3">
                <span className="text-sm font-medium text-ink">Quantity</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="glass-pill p-2 text-ink cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-8 text-center font-mono text-base font-bold text-ink">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((q) => Math.min(Math.max(1, avail), q + 1))
                    }
                    className="glass-pill p-2 text-ink cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={handleClose}
                className="btn-glass px-5 py-3.5 text-sm font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={avail === 0}
                onClick={handleConfirmAdd}
                className="btn-crimson flex-1 py-3.5 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Confirm Add · {formatINR(totalForQty)}</span>
              </button>
            </div>
          </>
        ) : (
          <div className="py-8 text-center space-y-5 my-auto">
            <div className="w-14 h-14 mx-auto bg-crimson text-white flex items-center justify-center rounded-md">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-2xl font-semibold text-ink">
                Added to Your Bag
              </h2>
              <p className="text-sm text-ink-muted mt-1">
                {product.title} · Size {activeVariant.sizeLabel} × {quantity}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={handleClose}
                className="btn-glass flex-1 py-3.5 text-sm font-medium cursor-pointer"
              >
                Continue Shopping
              </button>
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  setCartOpen(true);
                }}
                className="btn-crimson flex-1 py-3.5 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>View Bag &amp; Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
