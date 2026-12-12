"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  ShieldCheck,
  Smartphone,
  Store,
  Truck,
  UserCheck,
} from "lucide-react";
import { useMSquare } from "@/context/msquare-store";
import { formatINR } from "@/lib/pricing-engine";
import { NAVSARI_VALSAD_LOCATIONS } from "@/lib/seed-data";
import { Order } from "@/lib/types";

interface RazorpayCheckoutResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill: {
    name: string;
    contact: string;
  };
  theme: {
    color: string;
  };
  handler: (response: RazorpayCheckoutResponse) => void;
  modal?: {
    ondismiss?: () => void;
  };
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => { open: () => void };
  }
}

function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(Boolean(window.Razorpay)));
      existing.addEventListener("error", () => resolve(false));
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutPage() {
  const {
    cartItems,
    appliedCouponCode,
    quote,
    fulfillmentMode,
    setFulfillmentMode,
    selectedLocation,
    setSelectedLocationId,
    razorpayEnabled,
    placeOnlineOrder,
    finalizeConfirmedOrder,
    customerSession,
    registerStepBackHandler,
    completeCheckoutRedirect,
  } = useMSquare();

  const [step, setStep] = useState<"details" | "payment">("details");
  const [nameInput, setNameInput] = useState<string | null>(null);
  const [phoneInput, setPhoneInput] = useState<string | null>(null);
  const [addressInput, setAddressInput] = useState<string | null>(null);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<
    "RAZORPAY_UPI" | "COD" | null
  >(null);
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const paymentMethod =
    selectedPaymentMethod ?? (razorpayEnabled ? "RAZORPAY_UPI" : "COD");
  const customerName = nameInput ?? customerSession?.name ?? "";
  const customerPhone = phoneInput ?? customerSession?.phone ?? "";
  const addressLine = addressInput ?? customerSession?.defaultAddress ?? "";

  useEffect(() => {
    registerStepBackHandler(() => {
      if (step === "payment") {
        setStep("details");
        setCheckoutError(null);
        return true;
      }
      return false;
    });
    return () => registerStepBackHandler(null);
  }, [step, registerStepBackHandler]);

  const handleContinueToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError(null);
    if (quote.lines.length === 0) return;
    if (!customerName.trim() || !customerPhone.trim()) return;
    if (fulfillmentMode === "LOCAL_DELIVERY" && !addressLine.trim()) return;
    setStep("payment");
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError(null);
    if (quote.lines.length === 0 || submitting) return;

    const resolvedAddress =
      fulfillmentMode === "WAREHOUSE_PICKUP"
        ? "Chikhli Warehouse Pickup Counter"
        : addressLine.trim();

    if (paymentMethod === "COD") {
      setSubmitting(true);
      try {
        const order = await placeOnlineOrder({
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          addressLine: resolvedAddress,
          paymentMethod: "COD",
        });
        completeCheckoutRedirect(
          `/orders?placed=${encodeURIComponent(order.orderNumber)}`
        );
      } catch (err) {
        setCheckoutError(
          err instanceof Error ? err.message : "Could not place order."
        );
        setSubmitting(false);
      }
      return;
    }

    // Live Razorpay UPI Checkout Flow
    setSubmitting(true);
    try {
      const createRes = await fetch("/api/payments/razorpay/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          addressLine: resolvedAddress,
          fulfillmentMode,
          locationId: selectedLocation.id,
          couponCode: appliedCouponCode,
          cartItems,
        }),
      });

      const createData = (await createRes.json()) as {
        ok?: boolean;
        keyId?: string;
        orderId?: string;
        orderNumber?: string;
        razorpayOrderId?: string;
        amountPaise?: number;
        currency?: string;
        error?: string;
      };

      if (
        !createRes.ok ||
        !createData.ok ||
        !createData.keyId ||
        !createData.razorpayOrderId
      ) {
        throw new Error(
          createData.error || "Could not start Razorpay UPI checkout."
        );
      }

      const scriptReady = await loadRazorpayCheckoutScript();
      if (!scriptReady || !window.Razorpay) {
        await fetch("/api/payments/razorpay/cancel", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: createData.orderId,
            razorpayOrderId: createData.razorpayOrderId,
          }),
        });
        throw new Error(
          "Could not load Razorpay Checkout script. Check connection or choose Cash on Delivery."
        );
      }

      const rzp = new window.Razorpay({
        key: createData.keyId,
        amount: createData.amountPaise ?? quote.grandTotalPaise,
        currency: createData.currency ?? "INR",
        name: "M Square Menswear",
        description: `Order ${createData.orderNumber} (${
          fulfillmentMode === "WAREHOUSE_PICKUP"
            ? "Chikhli Pickup"
            : "Local Delivery"
        })`,
        order_id: createData.razorpayOrderId,
        prefill: {
          name: customerName.trim(),
          contact: customerPhone.replace(/\D/g, "").slice(-10),
        },
        theme: { color: "#dc2626" },
        handler: async (response) => {
          try {
            const verifyRes = await fetch("/api/payments/razorpay/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              }),
            });

            const verifyData = (await verifyRes.json()) as {
              ok?: boolean;
              order?: Order;
              error?: string;
            };

            if (!verifyRes.ok || !verifyData.ok || !verifyData.order) {
              throw new Error(
                verifyData.error || "Payment verification failed."
              );
            }

            finalizeConfirmedOrder(verifyData.order);
            completeCheckoutRedirect(
              `/orders?placed=${encodeURIComponent(verifyData.order.orderNumber)}`
            );
          } catch (err) {
            setCheckoutError(
              err instanceof Error
                ? err.message
                : "Payment verification failed. Contact M Square Chikhli if debited."
            );
            setSubmitting(false);
          }
        },
        modal: {
          ondismiss: async () => {
            await fetch("/api/payments/razorpay/cancel", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                orderId: createData.orderId,
                razorpayOrderId: createData.razorpayOrderId,
              }),
            }).catch(() => {});
            setSubmitting(false);
          },
        },
      });

      rzp.open();
    } catch (err) {
      setCheckoutError(
        err instanceof Error ? err.message : "Could not initiate UPI checkout."
      );
      setSubmitting(false);
    }
  };

  if (quote.lines.length === 0) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-semibold text-ink">Your Bag is Empty</h1>
        <p className="text-sm text-ink-muted">
          Add garments from our Men&apos;s collection before checking out.
        </p>
        <div className="flex items-center justify-center gap-2.5 pt-2">
          <Link
            href="/shop/men"
            className="btn-monochrome px-6 py-2.5 rounded-full text-sm font-semibold"
          >
            Shop Men
          </Link>
          <Link
            href="/orders"
            className="btn-glass px-5 py-2.5 rounded-full text-sm font-medium"
          >
            My Orders
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-6 space-y-6 w-full">
      {/* Step Progress Pill */}
      <div className="glass-surface rounded-[24px] p-3.5 sm:px-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm">
          <button
            type="button"
            onClick={() => setStep("details")}
            className={`px-3.5 py-1.5 rounded-full font-semibold cursor-pointer transition-colors ${
              step === "details"
                ? "bg-accent text-accent-ink"
                : "text-ink-soft hover:text-ink"
            }`}
          >
            1 · Details &amp; Delivery
          </button>
          <span className="text-ink-muted">/</span>
          <button
            type="button"
            disabled={
              !customerName.trim() ||
              !customerPhone.trim() ||
              (fulfillmentMode === "LOCAL_DELIVERY" && !addressLine.trim())
            }
            onClick={() => setStep("payment")}
            className={`px-3.5 py-1.5 rounded-full font-semibold cursor-pointer transition-colors disabled:opacity-40 ${
              step === "payment"
                ? "bg-accent text-accent-ink"
                : "text-ink-soft hover:text-ink"
            }`}
          >
            2 · Payment
          </button>
        </div>

        {customerSession ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-soft">
            <UserCheck className="w-4 h-4 text-crimson" />
            <span>Signed in as {customerSession.name}</span>
          </span>
        ) : (
          <Link
            href="/login?next=/checkout"
            className="text-xs font-semibold text-crimson hover:underline"
          >
            Customer Login (OTP) →
          </Link>
        )}
      </div>

      <form
        onSubmit={step === "details" ? handleContinueToPayment : handleSubmitPayment}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        <div className="lg:col-span-7 space-y-4">
          {step === "details" ? (
            <>
              {/* Fulfillment Switch */}
              <div className="glass-surface rounded-[28px] p-5 space-y-3">
                <div className="grid grid-cols-2 gap-2 p-1 rounded-full bg-field border border-line">
                  <button
                    type="button"
                    onClick={() => setFulfillmentMode("LOCAL_DELIVERY")}
                    className={`py-3 rounded-full text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer ${
                      fulfillmentMode === "LOCAL_DELIVERY"
                        ? "bg-accent text-accent-ink"
                        : "text-ink-soft"
                    }`}
                  >
                    <Truck className="w-4 h-4" />
                    <span>Home Delivery</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFulfillmentMode("WAREHOUSE_PICKUP")}
                    className={`py-3 rounded-full text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer ${
                      fulfillmentMode === "WAREHOUSE_PICKUP"
                        ? "bg-accent text-accent-ink"
                        : "text-ink-soft"
                    }`}
                  >
                    <Store className="w-4 h-4" />
                    <span>Chikhli Pickup (₹0)</span>
                  </button>
                </div>
              </div>

              {/* Details */}
              <div className="glass-surface rounded-[28px] p-5 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    required
                    type="text"
                    placeholder="Full Name (e.g. Rohan Desai)"
                    value={customerName}
                    onChange={(e) => setNameInput(e.target.value)}
                    className="w-full rounded-2xl bg-field border border-line px-4 py-3 text-base text-ink focus:outline-none focus:border-ink"
                  />
                  <input
                    required
                    type="tel"
                    placeholder="10-Digit Mobile Number"
                    value={customerPhone}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    className="w-full rounded-2xl bg-field border border-line px-4 py-3 text-base font-mono text-ink focus:outline-none focus:border-ink"
                  />
                </div>

                {fulfillmentMode === "LOCAL_DELIVERY" ? (
                  <div className="space-y-3">
                    <select
                      value={selectedLocation.id}
                      onChange={(e) => setSelectedLocationId(e.target.value)}
                      className="w-full rounded-2xl bg-field-solid border border-line px-4 py-3 text-base text-ink focus:outline-none"
                    >
                      {NAVSARI_VALSAD_LOCATIONS.map((loc) => (
                        <option key={loc.id} value={loc.id}>
                          {loc.name} ({loc.district}) · {loc.distanceKm} km
                        </option>
                      ))}
                    </select>
                    <input
                      required
                      type="text"
                      placeholder="House / Society / Landmark"
                      value={addressLine}
                      onChange={(e) => setAddressInput(e.target.value)}
                      className="w-full rounded-2xl bg-field border border-line px-4 py-3 text-base text-ink focus:outline-none focus:border-ink"
                    />
                  </div>
                ) : (
                  <div className="rounded-2xl bg-field p-4 text-sm text-ink-soft">
                    Chikhli Warehouse Counter · Open 10 AM – 8 PM · Try &amp; collect free with 6-digit OTP.
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="space-y-4">
              {/* Review Summary Chip */}
              <div className="glass-surface rounded-[28px] p-5 flex items-center justify-between gap-4">
                <div className="space-y-0.5 text-sm">
                  <div className="font-semibold text-ink">
                    {customerName} · {customerPhone}
                  </div>
                  <div className="text-ink-muted">
                    {fulfillmentMode === "WAREHOUSE_PICKUP"
                      ? "Chikhli Warehouse Pickup (₹0)"
                      : `${addressLine} · ${selectedLocation.name}`}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStep("details")}
                  className="btn-glass px-4 py-2 rounded-full text-xs font-semibold cursor-pointer shrink-0"
                >
                  Edit Details
                </button>
              </div>

              {/* Payment Selection */}
              <div className="glass-surface rounded-[28px] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-ink">
                    Choose Payment Method
                  </h2>
                  <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                    <ShieldCheck className="w-3.5 h-3.5 text-crimson" />
                    Secure Checkout
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedPaymentMethod("RAZORPAY_UPI")}
                    className={`p-5 rounded-2xl border text-left cursor-pointer transition-all ${
                      paymentMethod === "RAZORPAY_UPI"
                        ? "bg-dark-card text-dark-card-ink border-transparent shadow-lg"
                        : "bg-field text-ink-soft border-line"
                    }`}
                  >
                    <Smartphone className="w-5 h-5 mb-2" />
                    <div className="text-base font-semibold">Razorpay UPI</div>
                    <div className="text-xs opacity-75 mt-0.5">
                      {razorpayEnabled
                        ? "GPay, PhonePe, Paytm, Cards"
                        : "Add Razorpay keys in Vercel to activate"}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedPaymentMethod("COD")}
                    className={`p-5 rounded-2xl border text-left cursor-pointer transition-all ${
                      paymentMethod === "COD"
                        ? "bg-dark-card text-dark-card-ink border-transparent shadow-lg"
                        : "bg-field text-ink-soft border-line"
                    }`}
                  >
                    <Banknote className="w-5 h-5 mb-2" />
                    <div className="text-base font-semibold">
                      {fulfillmentMode === "WAREHOUSE_PICKUP"
                        ? "Pay at Chikhli Counter"
                        : "Cash on Delivery"}
                    </div>
                    <div className="text-xs opacity-75 mt-0.5">
                      Pay cash or UPI on handover
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Summary */}
        <div className="lg:col-span-5 glass-surface rounded-[28px] p-5 space-y-4 lg:sticky lg:top-24">
          <div className="space-y-2.5 max-h-60 overflow-y-auto">
            {quote.lines.map((line) => (
              <div
                key={line.variant.id}
                className="flex items-center gap-3 text-sm"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={line.product.gallery?.[0] ?? line.product.image}
                  alt={line.product.title}
                  className="w-13 h-15 rounded-xl object-cover border border-line"
                />
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-ink truncate">
                    {line.product.title}
                  </div>
                  <div className="text-xs text-ink-muted">
                    {line.variant.sizeLabel} × {line.cartItem.quantity}
                  </div>
                </div>
                <span className="font-mono font-semibold text-ink">
                  {formatINR(line.lineFinalTotalPaise)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-2 text-sm border-t border-line pt-3">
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
              <span>Delivery</span>
              <span className="font-mono text-ink">
                {quote.deliveryFeePaise === 0
                  ? "FREE"
                  : formatINR(quote.deliveryFeePaise)}
              </span>
            </div>
            <div className="flex justify-between text-lg font-semibold text-ink pt-2 border-t border-line">
              <span>Total</span>
              <span className="font-mono">
                {formatINR(quote.grandTotalPaise)}
              </span>
            </div>
          </div>

          {checkoutError && (
            <div className="rounded-2xl bg-crimson/15 border border-crimson/40 px-4 py-3 text-xs font-medium text-crimson">
              {checkoutError}
            </div>
          )}

          {step === "details" ? (
            <button
              type="submit"
              className="btn-crimson w-full py-4 rounded-full text-sm font-semibold cursor-pointer flex items-center justify-center gap-2"
            >
              <span>Continue to Payment</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={submitting}
              className="btn-crimson w-full py-4 rounded-full text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              {submitting
                ? "Confirming Inventory..."
                : paymentMethod === "RAZORPAY_UPI"
                ? `Pay ${formatINR(quote.grandTotalPaise)} via UPI`
                : `Place Order · ${formatINR(quote.grandTotalPaise)}`}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
