import { getPrisma } from "@/lib/prisma";
import { isRazorpayConfigured } from "@/lib/razorpay-helpers";
import {
  AudienceConfig,
  AudienceSlug,
  CategorySlug,
  Coupon,
  DeliverySlab,
  ExchangeRequest,
  HeroPoster,
  InventoryMovement,
  Order,
  PosterSliderConfig,
  PosterTheme,
  PriceSchedule,
  Product,
  SizeMeasurementRow,
} from "@/lib/types";
import type { Prisma } from "@/generated/prisma/client";

type ProductWithVariants = Prisma.ProductGetPayload<{
  include: { variants: true };
}>;

type OrderWithItems = Prisma.OrderGetPayload<{
  include: { items: true };
}>;

export function mapProductRow(row: ProductWithVariants): Product {
  const galleryRaw = Array.isArray(row.gallery)
    ? row.gallery.filter((x): x is string => typeof x === "string")
    : [];
  const gallery =
    galleryRaw.length > 0 ? galleryRaw.slice(0, 4) : [row.image];

  const audiencesRaw = Array.isArray(row.audiences)
    ? row.audiences.filter((x): x is AudienceSlug => typeof x === "string")
    : ["men" as AudienceSlug];

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle,
    category: row.categorySlug as CategorySlug,
    audiences: audiencesRaw,
    fabric: row.fabric,
    gsmOrWeight: row.gsmOrWeight,
    fitType: row.fitType as Product["fitType"],
    description: row.description,
    careInstructions: row.careInstructions,
    image: row.image || gallery[0],
    gallery,
    badge: row.badge ?? undefined,
    featured: row.featured,
    sizeChart: Array.isArray(row.sizeChart)
      ? (row.sizeChart as unknown as SizeMeasurementRow[])
      : [],
    variants: row.variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      barcode: v.barcode,
      colorName: v.colorName,
      colorHex: v.colorHex,
      sizeLabel: v.sizeLabel,
      mrpPaise: v.mrpPaise,
      baseSellingPricePaise: v.baseSellingPricePaise,
      discountType: v.discountType,
      discountValue: v.discountValue,
      isPremiumDiscount: v.isPremiumDiscount,
      stockOnHand: v.stockOnHand,
      stockReserved: v.stockReserved,
    })),
  };
}

export function mapOrderRow(row: OrderWithItems): Order {
  return {
    id: row.id,
    orderNumber: row.orderNumber,
    createdAt: row.createdAt.toISOString(),
    channel: row.channel,
    fulfillmentMode: row.fulfillmentMode,
    status: row.status,
    paymentMethod: row.paymentMethod,
    paymentStatus:
      row.paymentStatus === "PAID" ||
      row.paymentStatus === "COD_PENDING" ||
      row.paymentStatus === "COUNTER_PAID"
        ? row.paymentStatus
        : "COD_PENDING",
    customerName: row.customerName,
    customerPhone: row.customerPhone,
    locationName: row.locationName,
    addressLine: row.addressLine,
    distanceKm: row.distanceKm,
    promisedEta: row.promisedEta,
    pickupOtp: row.pickupOtp ?? undefined,
    deliveryOtp: row.deliveryOtp ?? undefined,
    riderName: row.riderName ?? undefined,
    couponCode: row.couponCode,
    mrpTotalPaise: row.mrpTotalPaise,
    itemDiscountTotalPaise: row.itemDiscountTotalPaise,
    couponDiscountTotalPaise: row.couponDiscountTotalPaise,
    deliveryFeePaise: row.deliveryFeePaise,
    grandTotalPaise: row.grandTotalPaise,
    items: row.items.map((item) => ({
      variantId: item.variantId ?? "",
      productId: item.productId,
      productTitle: item.productTitle,
      sku: item.sku,
      colorName: item.colorName,
      sizeLabel: item.sizeLabel,
      image: item.image,
      quantity: item.quantity,
      mrpPaise: item.mrpPaise,
      unitPriceAfterItemDiscountPaise: item.unitPriceAfterItemDiscountPaise,
      isPremiumDiscount: item.isPremiumDiscount,
      couponDiscountPaise: item.couponDiscountPaise,
      lineFinalTotalPaise: item.lineFinalTotalPaise,
    })),
  };
}

export interface PublicStoreSnapshot {
  audiences: AudienceConfig[];
  products: Product[];
  priceSchedules: PriceSchedule[];
  coupons: Coupon[];
  deliverySlabs: DeliverySlab[];
  freeAbovePaise: number;
  razorpayEnabled: boolean;
  heroPosters: HeroPoster[];
  posterSliderConfig: PosterSliderConfig;
}

export interface AdminScopedOps {
  orders: Order[];
  exchanges: ExchangeRequest[];
  movements: InventoryMovement[];
}

export async function getPublicStoreSnapshot(): Promise<PublicStoreSnapshot> {
  const prisma = getPrisma();

  const [
    audienceRows,
    productRows,
    scheduleRows,
    couponRows,
    slabRows,
    posterRows,
    storeConfigRow,
  ] = await Promise.all([
    prisma.audience.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.product.findMany({
      include: { variants: { orderBy: { createdAt: "asc" } } },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
    }),
    prisma.priceSchedule.findMany({ orderBy: { createdAt: "asc" } }),
    prisma.coupon.findMany({ where: { isActive: true } }),
    prisma.deliverySlab.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.heroPoster.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }),
    prisma.storeConfig.findUnique({ where: { id: "default" } }),
  ]);

  return {
    audiences: audienceRows.map((a) => ({
      slug: a.slug as AudienceSlug,
      name: a.name,
      tagline: a.tagline,
      isActive: a.isActive,
    })),
    products: productRows.map(mapProductRow),
    priceSchedules: scheduleRows.map((s) => ({
      id: s.id,
      name: s.name,
      productId: s.productId,
      discountType: s.discountType,
      discountValue: s.discountValue,
      isPremiumDiscount: s.isPremiumDiscount,
      isActive: s.isActive,
      windowLabel: s.windowLabel,
    })),
    coupons: couponRows.map((c) => ({
      code: c.code,
      label: c.label,
      discountType: c.discountType === "FLAT" ? "FLAT" : "PERCENT",
      discountValue: c.discountValue,
      minEligibleSubtotalPaise: c.minEligibleSubtotalPaise,
      maxDiscountPaise: c.maxDiscountPaise,
      isActive: c.isActive,
    })),
    deliverySlabs: slabRows.map((slab) => ({
      id: slab.id,
      label: slab.label,
      minKm: slab.minKm,
      maxKm: slab.maxKm,
      baseFeePaise: slab.baseFeePaise,
      perKmExtraPaise: slab.perKmExtraPaise,
      maxFeePaise: slab.maxFeePaise,
      etaText: slab.etaText,
    })),
    freeAbovePaise: storeConfigRow?.freeDeliveryAbovePaise ?? 150000,
    razorpayEnabled: isRazorpayConfigured(),
    heroPosters: posterRows.map((p) => ({
      id: p.id,
      isActive: p.isActive,
      badge: p.badge,
      headlineLine1: p.headlineLine1,
      headlineLine2: p.headlineLine2,
      description: p.description,
      offerPillText: p.offerPillText,
      primaryCtaLabel: p.primaryCtaLabel,
      primaryCtaHref: p.primaryCtaHref,
      secondaryCtaLabel: p.secondaryCtaLabel,
      secondaryCtaHref: p.secondaryCtaHref,
      imageUrl: p.imageUrl,
      posterTheme: p.posterTheme as PosterTheme,
      overlayOpacity: p.overlayOpacity,
      textAlignment: p.textAlignment === "center" ? "center" : "left",
      showServiceCards: p.showServiceCards,
    })),
    posterSliderConfig: {
      autoPlay: storeConfigRow?.sliderAutoPlay ?? true,
      intervalSeconds: storeConfigRow?.sliderIntervalSeconds ?? 6,
      transitionStyle:
        storeConfigRow?.sliderTransitionStyle === "smooth-fade"
          ? "smooth-fade"
          : "silk-slide",
    },
  };
}

export async function getAdminScopedOps(filter?: {
  phone?: string;
  email?: string;
}): Promise<AdminScopedOps> {
  const prisma = getPrisma();
  const cleanPhoneSuffix = filter?.phone?.replace(/\D/g, "").slice(-10) || "";
  const cleanEmail = filter?.email?.trim().toLowerCase() || "";
  const isCustomerScoped = Boolean(filter);

  const orConditions = [
    ...(cleanPhoneSuffix.length === 10
      ? [{ customerPhone: { endsWith: cleanPhoneSuffix } }]
      : []),
    ...(cleanEmail ? [{ customerEmail: cleanEmail }] : []),
  ];

  const orderRows =
    isCustomerScoped && orConditions.length === 0
      ? []
      : await prisma.order.findMany({
          where: isCustomerScoped ? { OR: orConditions } : undefined,
          include: { items: true },
          orderBy: { createdAt: "desc" },
          take: 100,
        });

  const customerOrderNumbers = isCustomerScoped
    ? orderRows.map((o) => o.orderNumber)
    : null;

  const [exchangeRows, movementRows] = await Promise.all([
    customerOrderNumbers && customerOrderNumbers.length === 0
      ? Promise.resolve([])
      : prisma.exchangeRequest.findMany({
          where: customerOrderNumbers
            ? { orderNumber: { in: customerOrderNumbers } }
            : undefined,
          orderBy: { createdAt: "desc" },
          take: 100,
        }),
    isCustomerScoped
      ? Promise.resolve([])
      : prisma.inventoryMovement.findMany({
          orderBy: { createdAt: "desc" },
          take: 150,
        }),
  ]);

  return {
    orders: orderRows.map(mapOrderRow),
    exchanges: exchangeRows.map((ex) => ({
      id: ex.id,
      orderNumber: ex.orderNumber,
      sku: ex.sku,
      productTitle: ex.productTitle,
      currentSize: ex.currentSize,
      requestedSize: ex.requestedSize,
      reason: ex.reason === "DEFECTIVE" ? "DEFECTIVE" : "SIZE_ISSUE",
      handoverMode:
        ex.handoverMode === "RIDER_PICKUP" ? "RIDER_PICKUP" : "WAREHOUSE_DROP",
      notes: ex.notes,
      status:
        ex.status === "APPROVED" ||
        ex.status === "IN_TRANSIT" ||
        ex.status === "COMPLETED"
          ? ex.status
          : "REQUESTED",
      createdAt: ex.createdAt.toISOString(),
    })),
    movements: movementRows.map((m) => ({
      id: m.id,
      sku: m.sku,
      productTitle: m.productTitle,
      delta: m.delta,
      reason: m.reason as InventoryMovement["reason"],
      note: m.note,
      createdAt: m.createdAt.toISOString(),
    })),
  };
}
