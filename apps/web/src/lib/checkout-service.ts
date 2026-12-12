import { getPrisma } from "@/lib/prisma";
import {
  calculateCartQuote,
  CartSummaryQuote,
} from "@/lib/pricing-engine";
import { getPublicStoreSnapshot, mapOrderRow } from "@/lib/store-repository";
import { NAVSARI_VALSAD_LOCATIONS } from "@/lib/catalog-constants";
import { CartItem, DistrictLocation, FulfillmentMode, Order } from "@/lib/types";
import type { Prisma } from "@/generated/prisma/client";

export class InsufficientStockError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InsufficientStockError";
  }
}

export async function computeAuthoritativeQuote(params: {
  cartItems: CartItem[];
  couponCode?: string | null;
  fulfillmentMode: FulfillmentMode;
  locationId: string;
}): Promise<{ quote: CartSummaryQuote; location: DistrictLocation }> {
  const prisma = getPrisma();
  const [snapshot, locationRows] = await Promise.all([
    getPublicStoreSnapshot(),
    prisma.districtLocation.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);

  const locations: DistrictLocation[] =
    locationRows.length > 0
      ? locationRows.map((l) => ({
          id: l.id,
          name: l.name,
          district: l.district === "Valsad" ? "Valsad" : "Navsari",
          pincode: l.pincode,
          distanceKm: l.distanceKm,
          etaText: l.etaText,
        }))
      : NAVSARI_VALSAD_LOCATIONS;

  const location =
    locations.find((l) => l.id === params.locationId) ?? locations[0];

  const quote = calculateCartQuote({
    cartItems: params.cartItems,
    products: snapshot.products,
    schedules: snapshot.priceSchedules,
    couponCode: params.couponCode ?? null,
    coupons: snapshot.coupons,
    fulfillmentMode: params.fulfillmentMode,
    distanceKm: location.distanceKm,
    slabs: snapshot.deliverySlabs,
    freeAbovePaise: snapshot.freeAbovePaise,
  });

  return { quote, location };
}

export async function lockAndAdjustVariantStock(
  tx: Prisma.TransactionClient,
  requested: {
    variantId: string;
    quantity: number;
    titleHint?: string;
    sizeHint?: string;
  }[],
  mode: "DEDUCT" | "RESERVE" = "DEDUCT"
) {
  const qtyByVariant = new Map<string, number>();
  const hintsByVariant = new Map<string, { title?: string; size?: string }>();

  for (const item of requested) {
    const qty = Math.max(1, Math.round(item.quantity));
    qtyByVariant.set(item.variantId, (qtyByVariant.get(item.variantId) ?? 0) + qty);
    hintsByVariant.set(item.variantId, {
      title: item.titleHint,
      size: item.sizeHint,
    });
  }

  // Deterministic lock order prevents deadlocks across concurrent requests
  const variantIds = Array.from(qtyByVariant.keys()).sort();

  for (const variantId of variantIds) {
    const qty = qtyByVariant.get(variantId) ?? 0;
    const rows = await tx.$queryRaw<
      Array<{
        id: string;
        sku: string;
        stockOnHand: number;
        stockReserved: number;
      }>
    >`
      SELECT "id", "sku", "stockOnHand", "stockReserved"
      FROM "ProductVariant"
      WHERE "id" = ${variantId}
      FOR UPDATE
    `;

    const variantRow = rows[0];
    if (!variantRow) {
      throw new InsufficientStockError("Selected size variant no longer exists.");
    }

    const available = Math.max(0, variantRow.stockOnHand - variantRow.stockReserved);
    if (available < qty) {
      const hint = hintsByVariant.get(variantId);
      const label = hint?.title
        ? `${hint.title}${hint.size ? ` (${hint.size})` : ""}`
        : variantRow.sku;
      throw new InsufficientStockError(
        `Only ${available} left in Chikhli stock for ${label}.`
      );
    }

    await tx.productVariant.update({
      where: { id: variantId },
      data:
        mode === "RESERVE"
          ? { stockReserved: variantRow.stockReserved + qty }
          : { stockOnHand: variantRow.stockOnHand - qty },
    });
  }
}

export async function lockAndDeductVariantStock(
  tx: Prisma.TransactionClient,
  requested: {
    variantId: string;
    quantity: number;
    titleHint?: string;
    sizeHint?: string;
  }[]
) {
  return lockAndAdjustVariantStock(tx, requested, "DEDUCT");
}

function buildOrderCreateData(params: {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  addressLine: string;
  fulfillmentMode: FulfillmentMode;
  location: DistrictLocation;
  quote: CartSummaryQuote;
  paymentMethod: "RAZORPAY_UPI" | "COD";
  paymentStatus: "PENDING" | "COD_PENDING";
  razorpayOrderId?: string;
}) {
  const isPickup = params.fulfillmentMode === "WAREHOUSE_PICKUP";
  const pickupOtp = isPickup
    ? String(Math.floor(100000 + Math.random() * 900000))
    : null;
  const deliveryOtp = !isPickup
    ? String(Math.floor(1000 + Math.random() * 9000))
    : null;

  return {
    orderNumber: params.orderNumber,
    channel: "ONLINE" as const,
    fulfillmentMode: params.fulfillmentMode,
    status: "CONFIRMED" as const,
    paymentMethod: params.paymentMethod,
    paymentStatus: params.paymentStatus,
    razorpayOrderId: params.razorpayOrderId ?? null,
    customerName: params.customerName.trim(),
    customerPhone: params.customerPhone.trim(),
    customerEmail: params.customerEmail?.trim().toLowerCase() || null,
    locationName: isPickup
      ? "Chikhli Warehouse HQ"
      : `${params.location.name} (${params.location.district})`,
    addressLine: isPickup
      ? "Chikhli Warehouse Pickup Counter, Navsari"
      : params.addressLine.trim(),
    distanceKm: isPickup ? 0 : params.location.distanceKm,
    promisedEta: params.quote.etaText,
    pickupOtp,
    deliveryOtp,
    couponCode: params.quote.couponApplied?.code ?? null,
    mrpTotalPaise: params.quote.mrpTotalPaise,
    itemDiscountTotalPaise: params.quote.itemDiscountTotalPaise,
    couponDiscountTotalPaise: params.quote.couponDiscountTotalPaise,
    deliveryFeePaise: params.quote.deliveryFeePaise,
    grandTotalPaise: params.quote.grandTotalPaise,
    items: {
      create: params.quote.lines.map((l) => ({
        variantId: l.variant.id,
        productId: l.product.id,
        productTitle: l.product.title,
        sku: l.variant.sku,
        colorName: l.variant.colorName,
        sizeLabel: l.variant.sizeLabel,
        image: l.product.gallery?.[0] ?? l.product.image,
        quantity: l.cartItem.quantity,
        mrpPaise: l.pricing.mrpPaise,
        unitPriceAfterItemDiscountPaise: l.pricing.effectiveUnitPricePaise,
        isPremiumDiscount: l.pricing.isPremiumDiscount,
        couponDiscountPaise: l.couponDiscountPaise,
        lineFinalTotalPaise: l.lineFinalTotalPaise,
      })),
    },
  };
}

async function upsertCustomerFromOrder(
  tx: Prisma.TransactionClient,
  params: {
    phone: string;
    email?: string | null;
    name: string;
    locationName: string;
    addressLine: string;
    isPickup: boolean;
  }
) {
  const cleanPhone = params.phone.replace(/\D/g, "").slice(-10);
  const cleanEmail = params.email?.trim().toLowerCase() || null;

  if (cleanEmail) {
    const byEmail = await tx.customerAccount.findUnique({
      where: { email: cleanEmail },
    });
    if (byEmail) {
      const phoneTaken =
        cleanPhone.length === 10
          ? await tx.customerAccount.findUnique({ where: { phone: cleanPhone } })
          : null;
      await tx.customerAccount.update({
        where: { id: byEmail.id },
        data: {
          name: params.name.trim(),
          ...(cleanPhone.length === 10 && (!phoneTaken || phoneTaken.id === byEmail.id)
            ? { phone: cleanPhone }
            : {}),
          defaultLocationId: params.locationName,
          ...(params.isPickup ? {} : { defaultAddress: params.addressLine.trim() }),
        },
      });
      return;
    }
  }

  if (cleanPhone.length !== 10) return;

  await tx.customerAccount.upsert({
    where: { phone: cleanPhone },
    update: {
      name: params.name.trim(),
      defaultLocationId: params.locationName,
      defaultAddress: params.isPickup ? undefined : params.addressLine.trim(),
    },
    create: {
      phone: cleanPhone,
      email: cleanEmail,
      name: params.name.trim(),
      defaultLocationId: params.locationName,
      defaultAddress: params.isPickup ? null : params.addressLine.trim(),
    },
  });
}

export async function createOnlineOrderTransaction(params: {
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  addressLine: string;
  fulfillmentMode: FulfillmentMode;
  locationId: string;
  couponCode?: string | null;
  paymentMethod: "COD";
  cartItems: CartItem[];
}): Promise<{ order: Order }> {
  const { quote, location } = await computeAuthoritativeQuote({
    cartItems: params.cartItems,
    couponCode: params.couponCode,
    fulfillmentMode: params.fulfillmentMode,
    locationId: params.locationId,
  });

  if (quote.lines.length === 0) {
    throw new Error("Bag items are invalid or out of stock.");
  }

  const isPickup = params.fulfillmentMode === "WAREHOUSE_PICKUP";
  const orderNumber = `MSQ-2026-${Math.floor(1050 + Math.random() * 8900)}`;
  const prisma = getPrisma();

  const orderRow = await prisma.$transaction(async (tx) => {
    await lockAndAdjustVariantStock(
      tx,
      quote.lines.map((l) => ({
        variantId: l.variant.id,
        quantity: l.cartItem.quantity,
        titleHint: l.product.title,
        sizeHint: l.variant.sizeLabel,
      })),
      "DEDUCT"
    );

    const created = await tx.order.create({
      data: buildOrderCreateData({
        orderNumber,
        customerName: params.customerName,
        customerPhone: params.customerPhone,
        customerEmail: params.customerEmail,
        addressLine: params.addressLine,
        fulfillmentMode: params.fulfillmentMode,
        location,
        quote,
        paymentMethod: "COD",
        paymentStatus: "COD_PENDING",
      }),
      include: { items: true },
    });

    await tx.inventoryMovement.createMany({
      data: quote.lines.map((l) => ({
        variantId: l.variant.id,
        sku: l.variant.sku,
        productTitle: l.product.title,
        delta: -l.cartItem.quantity,
        reason: "ONLINE_ORDER",
        note: `${orderNumber} (${isPickup ? "Chikhli Pickup" : "COD Delivery"})`,
      })),
    });

    await upsertCustomerFromOrder(tx, {
      phone: params.customerPhone,
      email: params.customerEmail,
      name: params.customerName,
      locationName: location.id,
      addressLine: params.addressLine,
      isPickup,
    });

    return created;
  });

  return { order: mapOrderRow(orderRow) };
}

export async function reservePendingRazorpayOrder(params: {
  orderNumber: string;
  razorpayOrderId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  addressLine: string;
  fulfillmentMode: FulfillmentMode;
  location: DistrictLocation;
  quote: CartSummaryQuote;
}): Promise<{ order: Order }> {
  const prisma = getPrisma();

  const orderRow = await prisma.$transaction(async (tx) => {
    await lockAndAdjustVariantStock(
      tx,
      params.quote.lines.map((l) => ({
        variantId: l.variant.id,
        quantity: l.cartItem.quantity,
        titleHint: l.product.title,
        sizeHint: l.variant.sizeLabel,
      })),
      "RESERVE"
    );

    return tx.order.create({
      data: buildOrderCreateData({
        orderNumber: params.orderNumber,
        customerName: params.customerName,
        customerPhone: params.customerPhone,
        customerEmail: params.customerEmail,
        addressLine: params.addressLine,
        fulfillmentMode: params.fulfillmentMode,
        location: params.location,
        quote: params.quote,
        paymentMethod: "RAZORPAY_UPI",
        paymentStatus: "PENDING",
        razorpayOrderId: params.razorpayOrderId,
      }),
      include: { items: true },
    });
  });

  return { order: mapOrderRow(orderRow) };
}

export async function confirmRazorpayOrderPaid(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): Promise<{ order: Order | null; alreadyConfirmed: boolean }> {
  const prisma = getPrisma();

  return prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<
      Array<{ id: string; paymentStatus: string }>
    >`
      SELECT "id", "paymentStatus"
      FROM "Order"
      WHERE "razorpayOrderId" = ${params.razorpayOrderId}
      FOR UPDATE
    `;

    const orderMeta = locked[0];
    if (!orderMeta) {
      return { order: null, alreadyConfirmed: false };
    }

    const existingFull = await tx.order.findUnique({
      where: { id: orderMeta.id },
      include: { items: true },
    });
    if (!existingFull) {
      return { order: null, alreadyConfirmed: false };
    }

    if (orderMeta.paymentStatus === "PAID") {
      return { order: mapOrderRow(existingFull), alreadyConfirmed: true };
    }

    const sortedItems = [...existingFull.items].sort((a, b) =>
      (a.variantId ?? "").localeCompare(b.variantId ?? "")
    );

    for (const item of sortedItems) {
      if (!item.variantId) continue;
      const vRows = await tx.$queryRaw<
        Array<{ stockOnHand: number; stockReserved: number }>
      >`
        SELECT "stockOnHand", "stockReserved"
        FROM "ProductVariant"
        WHERE "id" = ${item.variantId}
        FOR UPDATE
      `;
      const vRow = vRows[0];
      if (!vRow) continue;

      await tx.productVariant.update({
        where: { id: item.variantId },
        data: {
          stockOnHand: Math.max(0, vRow.stockOnHand - item.quantity),
          stockReserved: Math.max(0, vRow.stockReserved - item.quantity),
        },
      });
    }

    const updatedOrder = await tx.order.update({
      where: { id: existingFull.id },
      data: {
        status: "CONFIRMED",
        paymentStatus: "PAID",
        razorpayPaymentId: params.razorpayPaymentId,
        razorpaySignature: params.razorpaySignature,
      },
      include: { items: true },
    });

    await tx.inventoryMovement.createMany({
      data: existingFull.items.map((item) => ({
        variantId: item.variantId,
        sku: item.sku,
        productTitle: item.productTitle,
        delta: -item.quantity,
        reason: "ONLINE_ORDER",
        note: `${existingFull.orderNumber} (Razorpay UPI ${params.razorpayPaymentId})`,
      })),
    });

    await upsertCustomerFromOrder(tx, {
      phone: existingFull.customerPhone,
      email: existingFull.customerEmail,
      name: existingFull.customerName,
      locationName: existingFull.locationName,
      addressLine: existingFull.addressLine,
      isPickup: existingFull.fulfillmentMode === "WAREHOUSE_PICKUP",
    });

    return { order: mapOrderRow(updatedOrder), alreadyConfirmed: false };
  });
}

export async function releaseFailedRazorpayOrder(params: {
  orderId?: string;
  razorpayOrderId?: string;
}): Promise<boolean> {
  const prisma = getPrisma();

  return prisma.$transaction(async (tx) => {
    const locked = params.razorpayOrderId
      ? await tx.$queryRaw<Array<{ id: string; paymentStatus: string }>>`
          SELECT "id", "paymentStatus"
          FROM "Order"
          WHERE "razorpayOrderId" = ${params.razorpayOrderId}
          FOR UPDATE
        `
      : await tx.$queryRaw<Array<{ id: string; paymentStatus: string }>>`
          SELECT "id", "paymentStatus"
          FROM "Order"
          WHERE "id" = ${params.orderId ?? ""}
          FOR UPDATE
        `;

    const orderMeta = locked[0];
    if (!orderMeta || orderMeta.paymentStatus !== "PENDING") {
      return false;
    }

    const items = await tx.orderItem.findMany({
      where: { orderId: orderMeta.id },
      orderBy: { variantId: "asc" },
    });

    for (const item of items) {
      if (!item.variantId) continue;
      const vRows = await tx.$queryRaw<Array<{ stockReserved: number }>>`
        SELECT "stockReserved"
        FROM "ProductVariant"
        WHERE "id" = ${item.variantId}
        FOR UPDATE
      `;
      const vRow = vRows[0];
      if (!vRow) continue;

      await tx.productVariant.update({
        where: { id: item.variantId },
        data: {
          stockReserved: Math.max(0, vRow.stockReserved - item.quantity),
        },
      });
    }

    await tx.order.update({
      where: { id: orderMeta.id },
      data: {
        status: "CANCELLED",
        paymentStatus: "FAILED",
      },
    });

    return true;
  });
}
