"use client";

import React, { useState } from "react";
import { Check, Clock } from "lucide-react";
import { useMSquare } from "@/context/msquare-store";
import { DiscountType, Product, ProductVariant } from "@/lib/types";
import { formatINR, resolveVariantPrice } from "@/lib/pricing-engine";

function VariantPricingRow({
  product,
  variant,
}: {
  product: Product;
  variant: ProductVariant;
}) {
  const { priceSchedules, updateVariantPricing } = useMSquare();
  const [priceRupees, setPriceRupees] = useState(
    String(Math.round(variant.baseSellingPricePaise / 100))
  );
  const [discountType, setDiscountType] = useState<DiscountType>(
    variant.discountType
  );
  const [discountValue, setDiscountValue] = useState(
    discountType === "FLAT"
      ? String(Math.round(variant.discountValue / 100))
      : String(variant.discountValue)
  );
  const [isPremium, setIsPremium] = useState(variant.isPremiumDiscount);
  const [savedToast, setSavedToast] = useState(false);

  const resolved = resolveVariantPrice(variant, product.id, priceSchedules);

  const handleSave = () => {
    const parsedPricePaise = Math.max(
      100,
      Math.round(Number(priceRupees || 0) * 100)
    );
    const parsedDiscountRaw = Math.max(0, Number(discountValue || 0));
    const finalDiscountVal =
      discountType === "FLAT"
        ? Math.round(parsedDiscountRaw * 100)
        : discountType === "PERCENT"
        ? Math.min(90, Math.round(parsedDiscountRaw))
        : 0;

    updateVariantPricing(product.id, variant.id, {
      baseSellingPricePaise: parsedPricePaise,
      discountType,
      discountValue: finalDiscountVal,
      isPremiumDiscount: isPremium,
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1600);
  };

  return (
    <tr className="hover:bg-field/60 transition-colors">
      <td className="py-3.5 pr-4">
        <div className="font-semibold text-ink text-sm">{product.title}</div>
        <div className="text-xs font-mono text-ink-muted">
          {variant.sku} · {variant.sizeLabel}
        </div>
      </td>
      <td className="py-3.5 pr-3">
        <input
          type="number"
          min={1}
          value={priceRupees}
          onChange={(e) => setPriceRupees(e.target.value)}
          className="w-22 rounded-xl bg-field border border-line px-3 py-2 text-sm font-mono text-ink"
        />
      </td>
      <td className="py-3.5 pr-3">
        <select
          value={discountType}
          onChange={(e) => {
            const nextType = e.target.value as DiscountType;
            setDiscountType(nextType);
            if (nextType === "NONE") setDiscountValue("0");
          }}
          className="rounded-xl bg-field-solid border border-line px-3 py-2 text-sm text-ink"
        >
          <option value="NONE">None</option>
          <option value="PERCENT">% Off</option>
          <option value="FLAT">₹ Off</option>
        </select>
      </td>
      <td className="py-3.5 pr-3">
        <input
          type="number"
          min={0}
          disabled={discountType === "NONE"}
          value={discountValue}
          onChange={(e) => setDiscountValue(e.target.value)}
          className="w-18 rounded-xl bg-field border border-line px-3 py-2 text-sm font-mono text-ink disabled:opacity-40"
        />
      </td>
      <td className="py-3.5 pr-3">
        <button
          type="button"
          onClick={() => setIsPremium((v) => !v)}
          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
            isPremium
              ? "bg-crimson text-white"
              : "bg-field text-ink-soft"
          }`}
        >
          {isPremium ? "Premium" : "Regular"}
        </button>
      </td>
      <td className="py-3.5 pr-3 font-mono text-sm font-bold text-ink">
        {formatINR(resolved.effectiveUnitPricePaise)}
      </td>
      <td className="py-3.5 text-right">
        <button
          type="button"
          onClick={handleSave}
          className="btn-monochrome px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
        >
          {savedToast ? (
            <>
              <Check className="w-3 h-3" />
              <span>Saved</span>
            </>
          ) : (
            <span>Save</span>
          )}
        </button>
      </td>
    </tr>
  );
}

export function AdminPricingTab() {
  const { products, priceSchedules, toggleScheduleActive } = useMSquare();

  return (
    <div className="space-y-5">
      <div className="glass-surface rounded-[28px] p-5 space-y-4">
        <div>
          <h2 className="text-xl font-semibold text-ink">Dynamic Pricing</h2>
          <p className="text-sm text-ink-muted">
            Premium items block coupons automatically
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          {priceSchedules.map((sched) => (
            <div
              key={sched.id}
              className="rounded-2xl bg-field border border-line px-4 py-3 flex items-center gap-4"
            >
              <div className="flex items-center gap-2 text-sm font-medium text-ink">
                <Clock className="w-4 h-4 text-crimson" />
                <span>
                  {sched.name} ({sched.discountValue}% OFF)
                </span>
              </div>
              <button
                type="button"
                onClick={() => toggleScheduleActive(sched.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                  sched.isActive
                    ? "bg-crimson text-white"
                    : "bg-accent text-accent-ink"
                }`}
              >
                {sched.isActive ? "Active" : "Enable"}
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="glass-surface rounded-[28px] p-5 overflow-x-auto">
        <table className="w-full text-left min-w-[720px]">
          <thead>
            <tr className="border-b border-line text-xs font-mono uppercase text-ink-muted">
              <th className="pb-3 pr-4">Item</th>
              <th className="pb-3 pr-3">Price ₹</th>
              <th className="pb-3 pr-3">Type</th>
              <th className="pb-3 pr-3">Value</th>
              <th className="pb-3 pr-3">Coupon</th>
              <th className="pb-3 pr-3">Live</th>
              <th className="pb-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {products.flatMap((product) =>
              product.variants.map((variant) => (
                <VariantPricingRow
                  key={variant.id}
                  product={product}
                  variant={variant}
                />
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
