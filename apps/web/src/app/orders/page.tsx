"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, RefreshCw, Store, Truck, X } from "lucide-react";
import { useMSquare } from "@/context/msquare-store";
import { formatINR } from "@/lib/pricing-engine";
import { Order } from "@/lib/types";

function PlacedOrderBanner({ orders }: { orders: Order[] }) {
  const searchParams = useSearchParams();
  const placedNumber = searchParams.get("placed");
  if (!placedNumber) return null;

  const placedOrder = orders.find((o) => o.orderNumber === placedNumber);

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-dark rounded-[28px] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-crimson/40"
    >
      <div className="flex items-start gap-3.5">
        <div className="w-11 h-11 rounded-full bg-crimson text-crimson-ink flex items-center justify-center shrink-0">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-crimson">
            Order Confirmed
          </div>
          <h2 className="text-xl font-semibold mt-0.5">
            {placedNumber}
            {placedOrder ? ` · ${placedOrder.promisedEta}` : ""}
          </h2>
          {placedOrder?.pickupOtp && (
            <p className="text-sm text-dark-card-muted mt-1">
              Chikhli Pickup OTP:{" "}
              <strong className="font-mono text-white tracking-widest text-base">
                {placedOrder.pickupOtp}
              </strong>
            </p>
          )}
          {placedOrder?.deliveryOtp && !placedOrder?.pickupOtp && (
            <p className="text-sm text-dark-card-muted mt-1">
              Delivery OTP:{" "}
              <strong className="font-mono text-white tracking-widest text-base">
                {placedOrder.deliveryOtp}
              </strong>
            </p>
          )}
        </div>
      </div>

      <Link
        href="/shop/men"
        className="btn-monochrome px-5 py-2.5 rounded-full text-sm font-semibold text-center shrink-0"
      >
        Continue Shopping
      </Link>
    </motion.div>
  );
}

export default function OrdersPage() {
  const { orders, exchanges, submitExchangeRequest } = useMSquare();
  const [exchangeModalOrder, setExchangeModalOrder] = useState<Order | null>(
    null
  );
  const [selectedSku, setSelectedSku] = useState("");
  const [requestedSize, setRequestedSize] = useState("L / 34");
  const [reason, setReason] = useState<"SIZE_ISSUE" | "DEFECTIVE">("SIZE_ISSUE");
  const [handoverMode, setHandoverMode] = useState<
    "WAREHOUSE_DROP" | "RIDER_PICKUP"
  >("WAREHOUSE_DROP");
  const [notes, setNotes] = useState("");

  const openExchangeFor = (order: Order) => {
    setExchangeModalOrder(order);
    setSelectedSku(order.items[0]?.sku ?? "");
  };

  const handleExchangeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exchangeModalOrder) return;
    const item =
      exchangeModalOrder.items.find((i) => i.sku === selectedSku) ??
      exchangeModalOrder.items[0];
    if (!item) return;

    try {
      await submitExchangeRequest({
        orderNumber: exchangeModalOrder.orderNumber,
        sku: item.sku,
        productTitle: item.productTitle,
        currentSize: item.sizeLabel,
        requestedSize,
        reason,
        handoverMode,
        notes: notes || "Customer portal request",
      });
      setExchangeModalOrder(null);
      setNotes("");
    } catch {
      // keep modal open on failure
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 py-6 space-y-8 w-full">
      <Suspense fallback={null}>
        <PlacedOrderBanner orders={orders} />
      </Suspense>

      <div className="glass-surface rounded-[28px] p-5 sm:p-7 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-ink">
            Orders &amp; Exchanges
          </h1>
          <p className="text-sm text-ink-muted">
            Chikhli Pickups, 24–48h Deliveries &amp; 7-Day Swaps
          </p>
        </div>
        <Link
          href="/shop/men"
          className="btn-monochrome px-5 py-2.5 rounded-full text-sm font-semibold"
        >
          Shop Men
        </Link>
      </div>

      <div className="space-y-4">
        {orders.map((order) => (
          <div
            key={order.id}
            className="glass-card rounded-[28px] p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-base font-bold text-ink">
                  {order.orderNumber}
                </span>
                <span className="px-3 py-0.5 rounded-full bg-dark-card text-dark-card-ink text-xs font-semibold">
                  {order.status.replaceAll("_", " ")}
                </span>
              </div>
              <span className="font-mono text-base font-bold text-ink">
                {formatINR(order.grandTotalPaise)}
              </span>
            </div>

            <div className="flex items-center gap-2 text-sm text-ink-muted">
              {order.fulfillmentMode === "WAREHOUSE_PICKUP" ? (
                <Store className="w-4 h-4 text-ink" />
              ) : (
                <Truck className="w-4 h-4 text-crimson" />
              )}
              <span>
                {order.locationName} · {order.promisedEta}
              </span>
            </div>

            {order.pickupOtp && order.status !== "PICKED_UP" && (
              <div className="rounded-2xl bg-dark-card text-dark-card-ink px-4 py-3 flex items-center justify-between text-sm">
                <span>Chikhli Pickup OTP</span>
                <span className="font-mono text-lg font-bold tracking-[0.25em]">
                  {order.pickupOtp}
                </span>
              </div>
            )}

            <div className="space-y-2.5">
              {order.items.map((item) => (
                <div
                  key={`${order.id}-${item.sku}`}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.image}
                      alt={item.productTitle}
                      className="w-12 h-14 rounded-xl object-cover border border-line"
                    />
                    <div>
                      <div className="font-medium text-ink">
                        {item.productTitle}
                      </div>
                      <div className="text-xs text-ink-muted">
                        {item.sizeLabel} × {item.quantity}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono text-ink">
                    {formatINR(item.lineFinalTotalPaise)}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-line flex justify-end">
              <button
                type="button"
                onClick={() => openExchangeFor(order)}
                className="btn-glass px-4 py-2 rounded-full text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4 text-crimson" />
                <span>Exchange / Defect</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {exchanges.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-ink">Exchanges</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {exchanges.map((ex) => (
              <div
                key={ex.id}
                className="glass-surface rounded-3xl p-4 space-y-1 text-xs"
              >
                <div className="flex justify-between font-semibold text-ink">
                  <span className="font-mono">{ex.orderNumber}</span>
                  <span className="px-2 py-0.5 rounded-full bg-crimson text-crimson-ink text-[10px]">
                    {ex.status}
                  </span>
                </div>
                <div className="text-ink-soft">
                  {ex.productTitle} ({ex.currentSize} → {ex.requestedSize})
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <AnimatePresence>
        {exchangeModalOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setExchangeModalOrder(null)}
              className="fixed inset-0 bg-backdrop backdrop-blur-md"
            />
            <motion.form
              onSubmit={handleExchangeSubmit}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative z-10 w-full max-w-md glass-drawer rounded-[32px] border border-line-strong p-6 space-y-4 text-ink"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">
                  Exchange ({exchangeModalOrder.orderNumber})
                </h3>
                <button
                  type="button"
                  onClick={() => setExchangeModalOrder(null)}
                  className="text-ink-muted hover:text-ink cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <select
                value={selectedSku}
                onChange={(e) => setSelectedSku(e.target.value)}
                className="w-full rounded-2xl bg-field-solid border border-line px-3 py-2 text-xs text-ink"
              >
                {exchangeModalOrder.items.map((item) => (
                  <option key={item.sku} value={item.sku}>
                    {item.productTitle} ({item.sizeLabel})
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-2 gap-2">
                <select
                  value={reason}
                  onChange={(e) =>
                    setReason(e.target.value as "SIZE_ISSUE" | "DEFECTIVE")
                  }
                  className="rounded-2xl bg-field-solid border border-line px-3 py-2 text-xs text-ink"
                >
                  <option value="SIZE_ISSUE">Size Issue</option>
                  <option value="DEFECTIVE">Defect</option>
                </select>
                <input
                  required
                  type="text"
                  value={requestedSize}
                  onChange={(e) => setRequestedSize(e.target.value)}
                  placeholder="New size"
                  className="rounded-2xl bg-field border border-line px-3 py-2 text-xs text-ink"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setHandoverMode("WAREHOUSE_DROP")}
                  className={`py-2 rounded-full text-xs cursor-pointer ${
                    handoverMode === "WAREHOUSE_DROP"
                      ? "bg-accent text-accent-ink font-semibold"
                      : "bg-field text-ink-soft"
                  }`}
                >
                  Chikhli Drop
                </button>
                <button
                  type="button"
                  onClick={() => setHandoverMode("RIDER_PICKUP")}
                  className={`py-2 rounded-full text-xs cursor-pointer ${
                    handoverMode === "RIDER_PICKUP"
                      ? "bg-accent text-accent-ink font-semibold"
                      : "bg-field text-ink-soft"
                  }`}
                >
                  Rider Swap
                </button>
              </div>

              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notes..."
                className="w-full rounded-2xl bg-field border border-line px-3 py-2 text-xs text-ink"
              />

              <button
                type="submit"
                className="btn-crimson w-full py-3 rounded-full text-xs font-semibold cursor-pointer"
              >
                Submit Exchange
              </button>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
