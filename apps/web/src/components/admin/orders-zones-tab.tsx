"use client";

import React, { useState } from "react";
import { CheckCircle2, KeyRound, MapPin, RefreshCw, Truck } from "lucide-react";
import { useMSquare } from "@/context/msquare-store";
import { formatINR } from "@/lib/pricing-engine";

export function AdminOrdersZonesTab({
  mode,
}: {
  mode: "orders" | "zones-exchanges";
}) {
  const {
    orders,
    updateOrderStatus,
    verifyChikhliPickupOtp,
    deliverySlabs,
    updateDeliverySlab,
    freeAbovePaise,
    updateFreeThreshold,
    exchanges,
    updateExchangeStatus,
    audiences,
    toggleAudienceActive,
  } = useMSquare();

  const [otpInputs, setOtpInputs] = useState<Record<string, string>>({});
  const [otpErrorId, setOtpErrorId] = useState<string | null>(null);
  const [thresholdRupees, setThresholdRupees] = useState(
    String(Math.round(freeAbovePaise / 100))
  );

  if (mode === "orders") {
    return (
      <div className="space-y-4">
        <div className="glass-surface rounded-[28px] p-5 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-ink">
              Orders &amp; Pickup OTPs
            </h2>
            <p className="text-sm text-ink-muted">
              Sample Pickup OTP: <span className="font-mono text-ink">482910</span>
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {orders.map((order) => (
            <div
              key={order.id}
              className="glass-card rounded-[26px] p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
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

              <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-ink-muted">
                <span>
                  {order.customerName} · {order.locationName}
                </span>

                {order.fulfillmentMode === "WAREHOUSE_PICKUP" &&
                order.status !== "PICKED_UP" ? (
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <KeyRound className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="OTP"
                        value={otpInputs[order.id] ?? ""}
                        onChange={(e) => {
                          setOtpErrorId(null);
                          setOtpInputs((prev) => ({
                            ...prev,
                            [order.id]: e.target.value,
                          }));
                        }}
                        className="w-28 rounded-full bg-field border border-line pl-8 pr-3 py-1.5 text-xs font-mono text-ink"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await verifyChikhliPickupOtp(
                          order.id,
                          otpInputs[order.id] ?? ""
                        );
                        if (!ok) setOtpErrorId(order.id);
                      }}
                      className="btn-crimson px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer"
                    >
                      Verify
                    </button>
                    {otpErrorId === order.id && (
                      <span className="text-[11px] text-crimson font-semibold">
                        Invalid
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="flex gap-2">
                    {order.status === "CONFIRMED" && (
                      <button
                        type="button"
                        onClick={() => updateOrderStatus(order.id, "PACKING")}
                        className="btn-glass px-3 py-1.5 rounded-full text-xs cursor-pointer"
                      >
                        Pack
                      </button>
                    )}
                    {order.status === "PACKING" &&
                      order.fulfillmentMode === "LOCAL_DELIVERY" && (
                        <button
                          type="button"
                          onClick={() =>
                            updateOrderStatus(
                              order.id,
                              "OUT_FOR_DELIVERY",
                              "Kiran Ahir"
                            )
                          }
                          className="btn-monochrome px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Truck className="w-3.5 h-3.5" />
                          <span>Dispatch</span>
                        </button>
                      )}
                    {order.status === "OUT_FOR_DELIVERY" && (
                      <button
                        type="button"
                        onClick={() => updateOrderStatus(order.id, "DELIVERED")}
                        className="btn-crimson px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Delivered</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="glass-surface rounded-[28px] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-ink flex items-center gap-2">
            <MapPin className="w-4 h-4 text-crimson" />
            <span>Navsari &amp; Valsad Zones</span>
          </h2>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-ink-muted">Free &gt; ₹</span>
            <input
              type="number"
              value={thresholdRupees}
              onChange={(e) => setThresholdRupees(e.target.value)}
              className="w-20 rounded-full bg-field border border-line px-3 py-1 font-mono text-ink"
            />
            <button
              type="button"
              onClick={() =>
                updateFreeThreshold(
                  Math.max(0, Math.round(Number(thresholdRupees || 0) * 100))
                )
              }
              className="btn-monochrome px-3 py-1 rounded-full font-semibold cursor-pointer"
            >
              Save
            </button>
          </div>
        </div>

        <div className="divide-y divide-line">
          {deliverySlabs.map((slab) => (
            <div
              key={slab.id}
              className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm"
            >
              <span className="font-medium text-ink">{slab.label}</span>
              <div className="flex items-center gap-2 font-mono">
                <input
                  type="number"
                  defaultValue={Math.round(slab.baseFeePaise / 100)}
                  onBlur={(e) =>
                    updateDeliverySlab(
                      slab.id,
                      Math.round(Number(e.target.value || 0) * 100),
                      slab.maxFeePaise
                    )
                  }
                  className="w-18 rounded-xl bg-field border border-line px-2.5 py-1.5 text-ink"
                />
                <span className="text-ink-muted">max</span>
                <input
                  type="number"
                  defaultValue={Math.round(slab.maxFeePaise / 100)}
                  onBlur={(e) =>
                    updateDeliverySlab(
                      slab.id,
                      slab.baseFeePaise,
                      Math.round(Number(e.target.value || 0) * 100)
                    )
                  }
                  className="w-18 rounded-xl bg-field border border-line px-2.5 py-1.5 text-ink"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="glass-surface rounded-[28px] p-5 space-y-3">
        <h3 className="text-lg font-semibold text-ink flex items-center gap-2">
          <RefreshCw className="w-4 h-4 text-crimson" />
          <span>Exchanges</span>
        </h3>
        {exchanges.map((ex) => (
          <div
            key={ex.id}
            className="rounded-2xl bg-field p-4 flex flex-wrap items-center justify-between gap-3 text-sm"
          >
            <div>
              <div className="font-semibold text-ink">
                {ex.orderNumber} · {ex.productTitle}
              </div>
              <div className="text-xs text-ink-muted">
                {ex.currentSize} → {ex.requestedSize} · {ex.reason}
              </div>
            </div>
            <select
              value={ex.status}
              onChange={(e) =>
                updateExchangeStatus(ex.id, e.target.value as typeof ex.status)
              }
              className="rounded-full bg-field-solid border border-line px-3.5 py-1.5 text-xs font-mono text-ink"
            >
              <option value="REQUESTED">REQUESTED</option>
              <option value="APPROVED">APPROVED</option>
              <option value="IN_TRANSIT">IN_TRANSIT</option>
              <option value="COMPLETED">COMPLETED</option>
            </select>
          </div>
        ))}
      </div>

      <div className="glass-surface rounded-[28px] p-5 space-y-3">
        <h3 className="text-base font-semibold text-ink">Segments</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {audiences.map((aud) => (
            <div
              key={aud.slug}
              className="rounded-2xl bg-field p-3.5 flex items-center justify-between"
            >
              <span className="text-sm font-semibold text-ink">{aud.name}</span>
              <button
                type="button"
                onClick={() => toggleAudienceActive(aud.slug)}
                className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                  aud.isActive
                    ? "bg-crimson text-white"
                    : "bg-accent text-accent-ink"
                }`}
              >
                {aud.isActive ? "Live" : "Locked"}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
