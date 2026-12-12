import {
  CartItem,
  Coupon,
  DeliverySlab,
  DiscountType,
  FulfillmentMode,
  PriceSchedule,
  Product,
  ProductVariant,
  ResolvedVariantPrice,
} from "./types";

export const FREE_DELIVERY_THRESHOLD_PAISE = 150000; // ₹1,500

export function formatINR(paise: number): string {
  const rupees = Math.round(paise / 100);
  return `₹${rupees.toLocaleString("en-IN")}`;
}

function applyDiscount(
  basePricePaise: number,
  discountType: DiscountType,
  discountValue: number
): number {
  if (discountType === "PERCENT" && discountValue > 0) {
    const clamped = Math.min(90, Math.max(0, discountValue));
    return Math.max(0, Math.round(basePricePaise * (1 - clamped / 100)));
  }
  if (discountType === "FLAT" && discountValue > 0) {
    return Math.max(0, basePricePaise - discountValue);
  }
  return basePricePaise;
}

/**
 * Resolves live all-day dynamic price & per-item discount for a garment SKU.
 */
export function resolveVariantPrice(
  variant: ProductVariant,
  productId: string,
  schedules: PriceSchedule[]
): ResolvedVariantPrice {
  const activeSchedule = schedules.find(
    (s) => s.isActive && s.productId === productId
  );

  const discountType = activeSchedule
    ? activeSchedule.discountType
    : variant.discountType;
  const discountValue = activeSchedule
    ? activeSchedule.discountValue
    : variant.discountValue;
  const isPremiumDiscount = activeSchedule
    ? activeSchedule.isPremiumDiscount
    : variant.isPremiumDiscount;

  const effectiveUnitPricePaise = applyDiscount(
    variant.baseSellingPricePaise,
    discountType,
    discountValue
  );
  const itemDiscountPaise = Math.max(
    0,
    variant.mrpPaise - effectiveUnitPricePaise
  );
  const discountPercentEffective =
    variant.mrpPaise > 0
      ? Math.round((itemDiscountPaise / variant.mrpPaise) * 100)
      : 0;

  let discountLabel: string | null = null;
  if (discountType === "PERCENT" && discountValue > 0) {
    discountLabel = `${discountValue}% OFF`;
  } else if (discountType === "FLAT" && discountValue > 0) {
    discountLabel = `${formatINR(discountValue)} OFF`;
  } else if (itemDiscountPaise > 0) {
    discountLabel = `${discountPercentEffective}% OFF`;
  }

  return {
    mrpPaise: variant.mrpPaise,
    baseSellingPricePaise: variant.baseSellingPricePaise,
    effectiveUnitPricePaise,
    itemDiscountPaise,
    discountLabel,
    discountPercentEffective,
    isPremiumDiscount,
    scheduleAppliedName: activeSchedule ? activeSchedule.name : null,
  };
}

/**
 * Computes delivery charge for Chikhli Pickup (₹0) or Navsari/Valsad District Home Delivery.
 * Rules:
 * - Warehouse Pickup: ₹0
 * - Order above ₹1,500: ₹0
 * - 0–2.5 km: ₹10
 * - 2.5–5 km: ₹15 (Admin configurable)
 * - 5–10 km: ₹20
 * - 10–20 km: ₹35
 * - 20+ km (Navsari & Valsad districts): ₹35 + per-km step up to ₹100 max
 */
export function calculateDeliveryFee(
  mode: FulfillmentMode,
  merchandiseNetSubtotalPaise: number,
  distanceKm: number,
  slabs: DeliverySlab[],
  freeAbovePaise: number = FREE_DELIVERY_THRESHOLD_PAISE
): {
  feePaise: number;
  isFreeByThreshold: boolean;
  amountNeededForFreePaise: number;
  matchedSlabLabel: string;
  etaText: string;
} {
  if (mode === "WAREHOUSE_PICKUP") {
    return {
      feePaise: 0,
      isFreeByThreshold: false,
      amountNeededForFreePaise: 0,
      matchedSlabLabel: "Chikhli Warehouse Self-Pickup",
      etaText: "Ready in 2–4 hrs at Chikhli HQ",
    };
  }

  const isFreeByThreshold = merchandiseNetSubtotalPaise > freeAbovePaise;
  const amountNeededForFreePaise = isFreeByThreshold
    ? 0
    : Math.max(0, freeAbovePaise + 100 - merchandiseNetSubtotalPaise);

  const sortedSlabs = [...slabs].sort((a, b) => a.minKm - b.minKm);
  const matched =
    sortedSlabs.find(
      (s) =>
        distanceKm >= s.minKm && (s.maxKm === null || distanceKm <= s.maxKm)
    ) ?? sortedSlabs[sortedSlabs.length - 1];

  if (!matched) {
    return {
      feePaise: isFreeByThreshold ? 0 : 3500,
      isFreeByThreshold,
      amountNeededForFreePaise,
      matchedSlabLabel: "Standard Local Delivery",
      etaText: "24–48 hrs delivery",
    };
  }

  let computedFee = matched.baseFeePaise;
  if (matched.perKmExtraPaise > 0 && distanceKm > matched.minKm) {
    const extraKm = Math.ceil(distanceKm - matched.minKm);
    computedFee = Math.min(
      matched.maxFeePaise,
      matched.baseFeePaise + extraKm * matched.perKmExtraPaise
    );
  }

  return {
    feePaise: isFreeByThreshold ? 0 : computedFee,
    isFreeByThreshold,
    amountNeededForFreePaise,
    matchedSlabLabel: matched.label,
    etaText: matched.etaText,
  };
}

export interface CartCalculationLine {
  cartItem: CartItem;
  product: Product;
  variant: ProductVariant;
  pricing: ResolvedVariantPrice;
  lineMrpTotalPaise: number;
  lineAfterItemDiscountPaise: number;
  couponDiscountPaise: number;
  lineFinalTotalPaise: number;
}

export interface CartSummaryQuote {
  lines: CartCalculationLine[];
  mrpTotalPaise: number;
  itemDiscountTotalPaise: number;
  afterItemDiscountSubtotalPaise: number;
  eligibleForCouponSubtotalPaise: number;
  excludedPremiumCount: number;
  couponDiscountTotalPaise: number;
  couponApplied: Coupon | null;
  couponMessage: string | null;
  couponRejectedReason: string | null;
  merchandiseNetSubtotalPaise: number;
  deliveryFeePaise: number;
  isFreeDeliveryByThreshold: boolean;
  amountNeededForFreePaise: number;
  matchedSlabLabel: string;
  etaText: string;
  grandTotalPaise: number;
}

/**
 * Evaluates full cart pricing with mixed-cart Premium Discount coupon exclusion.
 */
export function calculateCartQuote(params: {
  cartItems: CartItem[];
  products: Product[];
  schedules: PriceSchedule[];
  couponCode: string | null;
  coupons: Coupon[];
  fulfillmentMode: FulfillmentMode;
  distanceKm: number;
  slabs: DeliverySlab[];
  freeAbovePaise?: number;
}): CartSummaryQuote {
  const {
    cartItems,
    products,
    schedules,
    couponCode,
    coupons,
    fulfillmentMode,
    distanceKm,
    slabs,
    freeAbovePaise = FREE_DELIVERY_THRESHOLD_PAISE,
  } = params;

  const rawLines: CartCalculationLine[] = [];
  for (const item of cartItems) {
    const product = products.find((p) => p.id === item.productId);
    const variant = product?.variants.find((v) => v.id === item.variantId);
    if (!product || !variant) continue;

    const pricing = resolveVariantPrice(variant, product.id, schedules);
    const qty = Math.max(1, item.quantity);

    rawLines.push({
      cartItem: { ...item, quantity: qty },
      product,
      variant,
      pricing,
      lineMrpTotalPaise: pricing.mrpPaise * qty,
      lineAfterItemDiscountPaise: pricing.effectiveUnitPricePaise * qty,
      couponDiscountPaise: 0,
      lineFinalTotalPaise: pricing.effectiveUnitPricePaise * qty,
    });
  }

  const mrpTotalPaise = rawLines.reduce((acc, l) => acc + l.lineMrpTotalPaise, 0);
  const afterItemDiscountSubtotalPaise = rawLines.reduce(
    (acc, l) => acc + l.lineAfterItemDiscountPaise,
    0
  );
  const itemDiscountTotalPaise = Math.max(
    0,
    mrpTotalPaise - afterItemDiscountSubtotalPaise
  );

  const eligibleLines = rawLines.filter((l) => !l.pricing.isPremiumDiscount);
  const excludedPremiumCount = rawLines.length - eligibleLines.length;
  const eligibleForCouponSubtotalPaise = eligibleLines.reduce(
    (acc, l) => acc + l.lineAfterItemDiscountPaise,
    0
  );

  let couponApplied: Coupon | null = null;
  let couponDiscountTotalPaise = 0;
  let couponMessage: string | null = null;
  let couponRejectedReason: string | null = null;

  const normalizedCode = couponCode?.trim().toUpperCase() || null;
  if (normalizedCode) {
    const foundCoupon = coupons.find(
      (c) => c.code.toUpperCase() === normalizedCode && c.isActive
    );

    if (!foundCoupon) {
      couponRejectedReason = `Coupon "${normalizedCode}" is invalid or expired.`;
    } else if (eligibleLines.length === 0) {
      couponRejectedReason =
        "Coupons cannot be applied because all items in your bag already have a Premium Discount.";
    } else if (
      eligibleForCouponSubtotalPaise < foundCoupon.minEligibleSubtotalPaise
    ) {
      couponRejectedReason = `Add ${formatINR(
        foundCoupon.minEligibleSubtotalPaise - eligibleForCouponSubtotalPaise
      )} more in regular (non-premium) items to unlock ${foundCoupon.code}.`;
    } else {
      couponApplied = foundCoupon;
      if (foundCoupon.discountType === "PERCENT") {
        const rawPct = Math.round(
          (eligibleForCouponSubtotalPaise * foundCoupon.discountValue) / 100
        );
        couponDiscountTotalPaise = Math.min(
          foundCoupon.maxDiscountPaise,
          rawPct
        );
      } else {
        couponDiscountTotalPaise = Math.min(
          foundCoupon.discountValue,
          eligibleForCouponSubtotalPaise
        );
      }

      // Distribute coupon discount proportionally across non-premium eligible lines
      let remaining = couponDiscountTotalPaise;
      eligibleLines.forEach((line, idx) => {
        const share =
          idx === eligibleLines.length - 1
            ? remaining
            : Math.round(
                (line.lineAfterItemDiscountPaise /
                  eligibleForCouponSubtotalPaise) *
                  couponDiscountTotalPaise
              );
        const clampedShare = Math.min(line.lineAfterItemDiscountPaise, share);
        line.couponDiscountPaise = clampedShare;
        line.lineFinalTotalPaise =
          line.lineAfterItemDiscountPaise - clampedShare;
        remaining -= clampedShare;
      });

      couponMessage =
        excludedPremiumCount > 0
          ? `${foundCoupon.code} applied to regular items (${excludedPremiumCount} Premium Discount item excluded).`
          : `${foundCoupon.code} applied (${formatINR(couponDiscountTotalPaise)} saved).`;
    }
  }

  const merchandiseNetSubtotalPaise = Math.max(
    0,
    afterItemDiscountSubtotalPaise - couponDiscountTotalPaise
  );

  const delivery = calculateDeliveryFee(
    fulfillmentMode,
    merchandiseNetSubtotalPaise,
    distanceKm,
    slabs,
    freeAbovePaise
  );

  return {
    lines: rawLines,
    mrpTotalPaise,
    itemDiscountTotalPaise,
    afterItemDiscountSubtotalPaise,
    eligibleForCouponSubtotalPaise,
    excludedPremiumCount,
    couponDiscountTotalPaise,
    couponApplied,
    couponMessage,
    couponRejectedReason,
    merchandiseNetSubtotalPaise,
    deliveryFeePaise: delivery.feePaise,
    isFreeDeliveryByThreshold: delivery.isFreeByThreshold,
    amountNeededForFreePaise: delivery.amountNeededForFreePaise,
    matchedSlabLabel: delivery.matchedSlabLabel,
    etaText: delivery.etaText,
    grandTotalPaise: merchandiseNetSubtotalPaise + delivery.feePaise,
  };
}
