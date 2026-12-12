import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/admin-guard";
import {
  InsufficientStockError,
  lockAndDeductVariantStock,
} from "@/lib/checkout-service";
import { resolveVariantPrice } from "@/lib/pricing-engine";
import { getPrisma } from "@/lib/prisma";
import { mapOrderRow, mapProductRow } from "@/lib/store-repository";

export async function POST(req: Request) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json()) as {
      items?: { productId: string; variantId: string; quantity: number }[];
      customerName?: string;
      customerPhone?: string;
      paymentMethod?: "COUNTER_CASH" | "COUNTER_UPI";
      extraWalkInDiscountPaise?: number;
    };

    const reqItems = Array.isArray(body.items) ? body.items : [];
    if (reqItems.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Add at least one SKU to complete POS sale." },
        { status: 400 }
      );
    }

    const prisma = getPrisma();
    const productIds = Array.from(new Set(reqItems.map((i) => i.productId)));

    const [productRows, scheduleRows] = await Promise.all([
      prisma.product.findMany({
        where: { id: { in: productIds } },
        include: { variants: true },
      }),
      prisma.priceSchedule.findMany({ where: { isActive: true } }),
    ]);

    const products = productRows.map(mapProductRow);
    const schedules = scheduleRows.map((s) => ({
      id: s.id,
      name: s.name,
      productId: s.productId,
      discountType: s.discountType,
      discountValue: s.discountValue,
      isPremiumDiscount: s.isPremiumDiscount,
      isActive: s.isActive,
      windowLabel: s.windowLabel,
    }));

    let mrpTotal = 0;
    let netAfterItem = 0;
    const lines: {
      variantId: string;
      productId: string;
      productTitle: string;
      sku: string;
      colorName: string;
      sizeLabel: string;
      image: string;
      quantity: number;
      mrpPaise: number;
      unitPriceAfterItemDiscountPaise: number;
      isPremiumDiscount: boolean;
      couponDiscountPaise: number;
      lineFinalTotalPaise: number;
    }[] = [];

    for (const item of reqItems) {
      const product = products.find((p) => p.id === item.productId);
      const variant = product?.variants.find((v) => v.id === item.variantId);
      if (!product || !variant) continue;

      const qty = Math.max(1, Math.round(Number(item.quantity)));
      const pricing = resolveVariantPrice(variant, product.id, schedules);
      mrpTotal += pricing.mrpPaise * qty;
      const lineTotal = pricing.effectiveUnitPricePaise * qty;
      netAfterItem += lineTotal;

      lines.push({
        variantId: variant.id,
        productId: product.id,
        productTitle: product.title,
        sku: variant.sku,
        colorName: variant.colorName,
        sizeLabel: variant.sizeLabel,
        image: product.gallery?.[0] ?? product.image,
        quantity: qty,
        mrpPaise: pricing.mrpPaise,
        unitPriceAfterItemDiscountPaise: pricing.effectiveUnitPricePaise,
        isPremiumDiscount: pricing.isPremiumDiscount,
        couponDiscountPaise: 0,
        lineFinalTotalPaise: lineTotal,
      });
    }

    if (lines.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Valid SKUs are required for counter bill." },
        { status: 400 }
      );
    }

    const extraDiscount = Math.min(
      netAfterItem,
      Math.max(0, Math.round(Number(body.extraWalkInDiscountPaise ?? 0)))
    );
    const paymentMethod =
      body.paymentMethod === "COUNTER_CASH" ? "COUNTER_CASH" : "COUNTER_UPI";
    const orderNumber = `MSQ-POS-${Math.floor(1000 + Math.random() * 8999)}`;

    const { orderRow, movements } = await prisma.$transaction(async (tx) => {
      await lockAndDeductVariantStock(
        tx,
        lines.map((l) => ({
          variantId: l.variantId,
          quantity: l.quantity,
          titleHint: l.productTitle,
          sizeHint: l.sizeLabel,
        }))
      );

      const orderRow = await tx.order.create({
        data: {
          orderNumber,
          channel: "WALKIN_POS",
          fulfillmentMode: "COUNTER_POS",
          status: "PICKED_UP",
          paymentMethod,
          paymentStatus: "COUNTER_PAID",
          customerName: body.customerName?.trim() || "Walk-In Customer",
          customerPhone: body.customerPhone?.trim() || "Counter Sale",
          locationName: "Chikhli Warehouse Counter",
          addressLine: "In-Person Counter Purchase",
          distanceKm: 0,
          promisedEta: "Handed Over",
          mrpTotalPaise: mrpTotal,
          itemDiscountTotalPaise: Math.max(0, mrpTotal - netAfterItem),
          couponDiscountTotalPaise: extraDiscount,
          deliveryFeePaise: 0,
          grandTotalPaise: Math.max(0, netAfterItem - extraDiscount),
          items: { create: lines },
        },
        include: { items: true },
      });

      const movementsData = lines.map((l) => ({
        variantId: l.variantId,
        sku: l.sku,
        productTitle: l.productTitle,
        delta: -l.quantity,
        reason: "WALKIN_POS",
        note: `Chikhli Counter Sale ${orderNumber} (${auth.session.staffName})`,
      }));

      await tx.inventoryMovement.createMany({ data: movementsData });
      return { orderRow, movements: movementsData };
    });

    return NextResponse.json({
      ok: true,
      order: mapOrderRow(orderRow),
      movements: movements.map((m, idx) => ({
        id: `mov-pos-${Date.now()}-${idx}`,
        ...m,
        createdAt: new Date().toISOString(),
      })),
    });
  } catch (error) {
    if (error instanceof InsufficientStockError) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 409 }
      );
    }
    console.error("POS checkout error:", error);
    return NextResponse.json(
      { ok: false, error: "Could not complete walk-in POS sale." },
      { status: 500 }
    );
  }
}
