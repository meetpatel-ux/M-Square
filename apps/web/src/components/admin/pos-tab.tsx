"use client";

import React, { useMemo, useState } from "react";
import { CheckCircle2, Plus, Search, Trash2 } from "lucide-react";
import { useMSquare } from "@/context/msquare-store";
import { formatINR, resolveVariantPrice } from "@/lib/pricing-engine";
import { Order } from "@/lib/types";

interface PosLine {
  productId: string;
  variantId: string;
  title: string;
  sku: string;
  sizeLabel: string;
  unitPricePaise: number;
  quantity: number;
}

export function AdminPosTab() {
  const { products, priceSchedules, recordWalkInPosSale } = useMSquare();
  const [query, setQuery] = useState("");
  const [posCart, setPosCart] = useState<PosLine[]>([]);
  const [customerName, setCustomerName] = useState("Walk-In");
  const [customerPhone, setCustomerPhone] = useState("");
  const [extraDiscountRupees, setExtraDiscountRupees] = useState("0");
  const [paymentMethod, setPaymentMethod] = useState<
    "COUNTER_UPI" | "COUNTER_CASH"
  >("COUNTER_UPI");
  const [lastPosOrder, setLastPosOrder] = useState<Order | null>(null);
  const [posError, setPosError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const flatSkus = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.flatMap((p) =>
      p.variants
        .filter((v) =>
          q
            ? p.title.toLowerCase().includes(q) ||
              v.sku.toLowerCase().includes(q) ||
              v.barcode.includes(q)
            : true
        )
        .map((v) => ({
          product: p,
          variant: v,
          pricing: resolveVariantPrice(v, p.id, priceSchedules),
        }))
    );
  }, [priceSchedules, products, query]);

  const addSkuToPos = (entry: (typeof flatSkus)[number]) => {
    if (entry.variant.stockOnHand - entry.variant.stockReserved <= 0) return;
    setPosCart((prev) => {
      const existing = prev.find((l) => l.variantId === entry.variant.id);
      if (existing) {
        return prev.map((l) =>
          l.variantId === entry.variant.id
            ? { ...l, quantity: l.quantity + 1 }
            : l
        );
      }
      return [
        ...prev,
        {
          productId: entry.product.id,
          variantId: entry.variant.id,
          title: entry.product.title,
          sku: entry.variant.sku,
          sizeLabel: entry.variant.sizeLabel,
          unitPricePaise: entry.pricing.effectiveUnitPricePaise,
          quantity: 1,
        },
      ];
    });
  };

  const subtotalPaise = posCart.reduce(
    (s, l) => s + l.unitPricePaise * l.quantity,
    0
  );
  const extraDiscountPaise = Math.max(
    0,
    Math.round(Number(extraDiscountRupees || 0) * 100)
  );
  const finalTotalPaise = Math.max(0, subtotalPaise - extraDiscountPaise);

  const handleCompletePos = async () => {
    setPosError(null);
    if (posCart.length === 0 || submitting) return;
    setSubmitting(true);
    try {
      const created = await recordWalkInPosSale({
        items: posCart.map((l) => ({
          productId: l.productId,
          variantId: l.variantId,
          quantity: l.quantity,
        })),
        customerName,
        customerPhone,
        paymentMethod,
        extraWalkInDiscountPaise: extraDiscountPaise,
      });
      if (created) {
        setLastPosOrder(created);
        setPosCart([]);
        setExtraDiscountRupees("0");
      }
    } catch (err) {
      setPosError(
        err instanceof Error ? err.message : "Could not complete POS bill."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-7 glass-surface rounded-[28px] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold text-ink">Chikhli POS</h2>
          <div className="relative">
            <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Scan SKU / Name"
              className="w-60 rounded-full bg-field border border-line pl-9 pr-3.5 py-2 text-sm text-ink"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[500px] overflow-y-auto">
          {flatSkus.map((entry) => {
            const avail = Math.max(
              0,
              entry.variant.stockOnHand - entry.variant.stockReserved
            );
            return (
              <button
                key={entry.variant.id}
                type="button"
                disabled={avail <= 0}
                onClick={() => addSkuToPos(entry)}
                className="glass-card rounded-2xl p-3.5 text-left flex items-center justify-between gap-2 cursor-pointer disabled:opacity-40"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-ink truncate">
                    {entry.product.title}
                  </div>
                  <div className="text-xs font-mono text-ink-muted">
                    {entry.variant.sizeLabel} · {avail} left
                  </div>
                  <div className="text-sm font-mono font-bold text-ink mt-0.5">
                    {formatINR(entry.pricing.effectiveUnitPricePaise)}
                  </div>
                </div>
                <div className="w-8 h-8 rounded-full bg-accent text-accent-ink flex items-center justify-center shrink-0">
                  <Plus className="w-4 h-4" />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Black POS Receipt */}
      <div className="lg:col-span-5 glass-dark rounded-[28px] p-6 space-y-4">
        <h3 className="text-base font-semibold">Counter Bill</h3>

        {lastPosOrder && (
          <div className="rounded-2xl bg-white/10 p-3 text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-crimson shrink-0" />
            <span>
              {lastPosOrder.orderNumber} ·{" "}
              {formatINR(lastPosOrder.grandTotalPaise)}
            </span>
          </div>
        )}

        {posError && (
          <div className="rounded-2xl bg-crimson/20 border border-crimson/40 p-3 text-xs font-medium text-white">
            {posError}
          </div>
        )}

        <div className="space-y-2 max-h-52 overflow-y-auto">
          {posCart.length === 0 ? (
            <p className="text-sm text-dark-card-muted py-6 text-center">
              Tap items to bill
            </p>
          ) : (
            posCart.map((line) => (
              <div
                key={line.variantId}
                className="rounded-2xl bg-white/8 p-3.5 flex items-center justify-between gap-2 text-sm"
              >
                <div className="min-w-0">
                  <div className="font-medium truncate">{line.title}</div>
                  <div className="text-xs text-dark-card-muted">
                    {line.sizeLabel} × {line.quantity}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono">
                    {formatINR(line.unitPricePaise * line.quantity)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPosCart((p) =>
                        p.filter((i) => i.variantId !== line.variantId)
                      )
                    }
                    className="text-zinc-400 hover:text-white cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-white/10 text-sm">
          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Name"
            className="rounded-2xl bg-white/10 px-3.5 py-2.5 text-white placeholder:text-zinc-400"
          />
          <input
            type="tel"
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            placeholder="Phone"
            className="rounded-2xl bg-white/10 px-3.5 py-2.5 text-white font-mono placeholder:text-zinc-400"
          />
          <input
            type="number"
            min={0}
            value={extraDiscountRupees}
            onChange={(e) => setExtraDiscountRupees(e.target.value)}
            placeholder="Discount ₹"
            className="rounded-2xl bg-white/10 px-3.5 py-2.5 text-white font-mono"
          />
          <select
            value={paymentMethod}
            onChange={(e) =>
              setPaymentMethod(e.target.value as "COUNTER_UPI" | "COUNTER_CASH")
            }
            className="rounded-2xl bg-zinc-900 px-3.5 py-2.5 text-white"
          >
            <option value="COUNTER_UPI">UPI</option>
            <option value="COUNTER_CASH">Cash</option>
          </select>
        </div>

        <div className="flex justify-between items-center pt-2 border-t border-white/10">
          <span className="text-sm text-dark-card-muted">Total</span>
          <span className="text-2xl font-mono font-bold">
            {formatINR(finalTotalPaise)}
          </span>
        </div>

        <button
          type="button"
          disabled={posCart.length === 0 || submitting}
          onClick={handleCompletePos}
          className="btn-crimson w-full py-3.5 rounded-full text-sm font-semibold cursor-pointer disabled:opacity-40"
        >
          {submitting ? "Syncing Chikhli Stock..." : "Charge & Sync Stock"}
        </button>
      </div>
    </div>
  );
}
