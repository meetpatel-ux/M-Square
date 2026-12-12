import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/admin-guard";
import { getPrisma } from "@/lib/prisma";
import { mapProductRow } from "@/lib/store-repository";
import { CategorySlug, DiscountType, Product } from "@/lib/types";

const FALLBACK_IMAGES: Record<CategorySlug, string> = {
  "baggy-pants": "/images/baggy-pants.jpg",
  hoodies: "/images/hoodie.jpg",
  "t-shirts": "/images/oversized-tee.jpg",
  shirts: "/images/shirt.jpg",
  "track-pants": "/images/track-pants.jpg",
  socks: "/images/socks.jpg",
};

export async function POST(req: Request) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json()) as {
      id?: string;
      slug?: string;
      variantId?: string;
      sku?: string;
      title?: string;
      subtitle?: string;
      category?: CategorySlug;
      fabric?: string;
      gsmOrWeight?: string;
      fitType?: Product["fitType"];
      colorName?: string;
      colorHex?: string;
      sizeLabel?: string;
      mrpPaise?: number;
      baseSellingPricePaise?: number;
      discountType?: DiscountType;
      discountValue?: number;
      isPremiumDiscount?: boolean;
      stockOnHand?: number;
      images?: string[];
    };

    const title = body.title?.trim();
    const category = body.category;
    if (!title || !category || !(category in FALLBACK_IMAGES)) {
      return NextResponse.json(
        { ok: false, error: "Valid title and category are required." },
        { status: 400 }
      );
    }

    const suffix = Date.now().toString(36).slice(-6);
    const productId = body.id?.trim() || `prod-${suffix}`;
    const variantId = body.variantId?.trim() || `var-${suffix}`;
    const sku = body.sku?.trim() || `MSQ-NEW-${suffix.toUpperCase()}`;
    const slug =
      body.slug?.trim() ||
      `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${suffix}`;

    const gallery =
      Array.isArray(body.images) && body.images.length > 0
        ? body.images.slice(0, 4)
        : [FALLBACK_IMAGES[category]];

    const stockOnHand = Math.max(0, Math.round(Number(body.stockOnHand ?? 0)));
    const mrpPaise = Math.max(100, Math.round(Number(body.mrpPaise ?? 99900)));
    const baseSellingPricePaise = Math.max(
      100,
      Math.round(Number(body.baseSellingPricePaise ?? mrpPaise))
    );
    const discountType: DiscountType =
      body.discountType === "PERCENT" || body.discountType === "FLAT"
        ? body.discountType
        : "NONE";
    const discountValue = Math.max(0, Math.round(Number(body.discountValue ?? 0)));
    const isPremiumDiscount = Boolean(body.isPremiumDiscount);
    const subtitle = body.subtitle?.trim() || "M Square Chikhli Studio";
    const fitType = body.fitType || "Baggy";
    const sizeLabel = body.sizeLabel?.trim() || "L";

    const prisma = getPrisma();

    const { productRow, movementRow } = await prisma.$transaction(async (tx) => {
      const productRow = await tx.product.create({
        data: {
          id: productId,
          slug,
          title,
          subtitle,
          categorySlug: category,
          audiences: ["men"],
          fabric: body.fabric?.trim() || "100% Cotton",
          gsmOrWeight: body.gsmOrWeight?.trim() || "320 GSM",
          fitType,
          description: `${subtitle}. Stocked directly at M Square Chikhli HQ for pickup or 24–48h Navsari & Valsad delivery.`,
          careInstructions: "Cold machine wash inside out.",
          image: gallery[0],
          gallery,
          badge: isPremiumDiscount ? "PREMIUM OFFER" : "NEW ARRIVAL",
          featured: true,
          sizeChart: [
            {
              size: sizeLabel,
              chestOrWaist: "Standard M Square Cut",
              lengthOrInseam: "Regular",
              fitNote: `${fitType} silhouette`,
            },
          ],
          variants: {
            create: {
              id: variantId,
              sku,
              barcode: `8904009${Date.now().toString().slice(-5)}`,
              colorName: body.colorName?.trim() || "Black",
              colorHex: body.colorHex?.trim() || "#121316",
              sizeLabel,
              mrpPaise,
              baseSellingPricePaise,
              discountType,
              discountValue,
              isPremiumDiscount,
              stockOnHand,
              stockReserved: 0,
            },
          },
        },
        include: { variants: true },
      });

      const movementRow = await tx.inventoryMovement.create({
        data: {
          variantId,
          sku,
          productTitle: title,
          delta: stockOnHand,
          reason: "RESTOCK",
          note: `Added by ${auth.session.staffName} (${auth.session.identifier})`,
        },
      });

      return { productRow, movementRow };
    });

    return NextResponse.json({
      ok: true,
      product: mapProductRow(productRow),
      movement: {
        id: movementRow.id,
        sku: movementRow.sku,
        productTitle: movementRow.productTitle,
        delta: movementRow.delta,
        reason: movementRow.reason,
        note: movementRow.note,
        createdAt: movementRow.createdAt.toISOString(),
      },
    });
  } catch (error) {
    console.error("Create product error:", error);
    return NextResponse.json(
      { ok: false, error: "Could not publish product." },
      { status: 500 }
    );
  }
}
