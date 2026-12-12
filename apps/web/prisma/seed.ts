import dotenv from "dotenv";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import {
  CATEGORIES,
  INITIAL_AUDIENCES,
  INITIAL_COUPONS,
  INITIAL_DELIVERY_SLABS,
  INITIAL_EXCHANGES,
  INITIAL_HERO_POSTERS,
  INITIAL_MOVEMENTS,
  INITIAL_ORDERS,
  INITIAL_POSTER_SLIDER_CONFIG,
  INITIAL_PRICE_SCHEDULES,
  INITIAL_PRODUCTS,
  NAVSARI_VALSAD_LOCATIONS,
} from "../src/lib/seed-data";

dotenv.config({ path: ".env.local" });
dotenv.config();

async function main() {
  const connectionString =
    process.env.DATABASE_URL ?? process.env.DATABASE_URL_POOLED;
  if (!connectionString) {
    throw new Error("DATABASE_URL is missing in .env.local or environment.");
  }

  const pool = new Pool({ connectionString });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  try {
    console.log("Seeding M Square database...");

    for (let idx = 0; idx < INITIAL_AUDIENCES.length; idx++) {
      const a = INITIAL_AUDIENCES[idx];
      await prisma.audience.upsert({
        where: { slug: a.slug },
        update: { name: a.name, tagline: a.tagline, isActive: a.isActive, sortOrder: idx },
        create: {
          slug: a.slug,
          name: a.name,
          tagline: a.tagline,
          isActive: a.isActive,
          sortOrder: idx,
        },
      });
    }

    for (let idx = 0; idx < CATEGORIES.length; idx++) {
      const c = CATEGORIES[idx];
      await prisma.category.upsert({
        where: { slug: c.slug },
        update: {
          name: c.name,
          shortLabel: c.shortLabel,
          description: c.description,
          image: c.image,
          sizeType: c.sizeType,
          sortOrder: idx,
        },
        create: {
          slug: c.slug,
          name: c.name,
          shortLabel: c.shortLabel,
          description: c.description,
          image: c.image,
          sizeType: c.sizeType,
          sortOrder: idx,
        },
      });
    }

    await prisma.storeConfig.upsert({
      where: { id: "default" },
      update: {
        freeDeliveryAbovePaise: 150000,
        sliderAutoPlay: INITIAL_POSTER_SLIDER_CONFIG.autoPlay,
        sliderIntervalSeconds: INITIAL_POSTER_SLIDER_CONFIG.intervalSeconds,
        sliderTransitionStyle: INITIAL_POSTER_SLIDER_CONFIG.transitionStyle,
      },
      create: {
        id: "default",
        freeDeliveryAbovePaise: 150000,
        sliderAutoPlay: INITIAL_POSTER_SLIDER_CONFIG.autoPlay,
        sliderIntervalSeconds: INITIAL_POSTER_SLIDER_CONFIG.intervalSeconds,
        sliderTransitionStyle: INITIAL_POSTER_SLIDER_CONFIG.transitionStyle,
      },
    });

    for (let idx = 0; idx < INITIAL_DELIVERY_SLABS.length; idx++) {
      const slab = INITIAL_DELIVERY_SLABS[idx];
      await prisma.deliverySlab.upsert({
        where: { id: slab.id },
        update: {
          label: slab.label,
          minKm: slab.minKm,
          maxKm: slab.maxKm,
          baseFeePaise: slab.baseFeePaise,
          perKmExtraPaise: slab.perKmExtraPaise,
          maxFeePaise: slab.maxFeePaise,
          etaText: slab.etaText,
          sortOrder: idx,
        },
        create: {
          id: slab.id,
          label: slab.label,
          minKm: slab.minKm,
          maxKm: slab.maxKm,
          baseFeePaise: slab.baseFeePaise,
          perKmExtraPaise: slab.perKmExtraPaise,
          maxFeePaise: slab.maxFeePaise,
          etaText: slab.etaText,
          sortOrder: idx,
        },
      });
    }

    for (let idx = 0; idx < NAVSARI_VALSAD_LOCATIONS.length; idx++) {
      const loc = NAVSARI_VALSAD_LOCATIONS[idx];
      await prisma.districtLocation.upsert({
        where: { id: loc.id },
        update: {
          name: loc.name,
          district: loc.district,
          pincode: loc.pincode,
          distanceKm: loc.distanceKm,
          etaText: loc.etaText,
          sortOrder: idx,
        },
        create: {
          id: loc.id,
          name: loc.name,
          district: loc.district,
          pincode: loc.pincode,
          distanceKm: loc.distanceKm,
          etaText: loc.etaText,
          sortOrder: idx,
        },
      });
    }

    for (const coupon of INITIAL_COUPONS) {
      await prisma.coupon.upsert({
        where: { code: coupon.code },
        update: {
          label: coupon.label,
          discountType: coupon.discountType,
          discountValue: coupon.discountValue,
          minEligibleSubtotalPaise: coupon.minEligibleSubtotalPaise,
          maxDiscountPaise: coupon.maxDiscountPaise,
          isActive: coupon.isActive,
        },
        create: {
          code: coupon.code,
          label: coupon.label,
          discountType: coupon.discountType,
          discountValue: coupon.discountValue,
          minEligibleSubtotalPaise: coupon.minEligibleSubtotalPaise,
          maxDiscountPaise: coupon.maxDiscountPaise,
          isActive: coupon.isActive,
        },
      });
    }

    for (const p of INITIAL_PRODUCTS) {
      await prisma.product.upsert({
        where: { id: p.id },
        update: {
          slug: p.slug,
          title: p.title,
          subtitle: p.subtitle,
          categorySlug: p.category,
          audiences: p.audiences,
          fabric: p.fabric,
          gsmOrWeight: p.gsmOrWeight,
          fitType: p.fitType,
          description: p.description,
          careInstructions: p.careInstructions,
          image: p.image,
          gallery: p.gallery,
          badge: p.badge ?? null,
          featured: p.featured,
          sizeChart: JSON.parse(JSON.stringify(p.sizeChart)),
        },
        create: {
          id: p.id,
          slug: p.slug,
          title: p.title,
          subtitle: p.subtitle,
          categorySlug: p.category,
          audiences: p.audiences,
          fabric: p.fabric,
          gsmOrWeight: p.gsmOrWeight,
          fitType: p.fitType,
          description: p.description,
          careInstructions: p.careInstructions,
          image: p.image,
          gallery: p.gallery,
          badge: p.badge ?? null,
          featured: p.featured,
          sizeChart: JSON.parse(JSON.stringify(p.sizeChart)),
        },
      });

      for (const v of p.variants) {
        await prisma.productVariant.upsert({
          where: { id: v.id },
          update: {
            productId: p.id,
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
          },
          create: {
            id: v.id,
            productId: p.id,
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
          },
        });
      }
    }

    for (const sched of INITIAL_PRICE_SCHEDULES) {
      await prisma.priceSchedule.upsert({
        where: { id: sched.id },
        update: {
          name: sched.name,
          productId: sched.productId,
          discountType: sched.discountType,
          discountValue: sched.discountValue,
          isPremiumDiscount: sched.isPremiumDiscount,
          isActive: sched.isActive,
          windowLabel: sched.windowLabel,
        },
        create: {
          id: sched.id,
          name: sched.name,
          productId: sched.productId,
          discountType: sched.discountType,
          discountValue: sched.discountValue,
          isPremiumDiscount: sched.isPremiumDiscount,
          isActive: sched.isActive,
          windowLabel: sched.windowLabel,
        },
      });
    }

    for (let idx = 0; idx < INITIAL_HERO_POSTERS.length; idx++) {
      const poster = INITIAL_HERO_POSTERS[idx];
      await prisma.heroPoster.upsert({
        where: { id: poster.id },
        update: {
          isActive: poster.isActive,
          sortOrder: idx,
          badge: poster.badge,
          headlineLine1: poster.headlineLine1,
          headlineLine2: poster.headlineLine2,
          description: poster.description,
          offerPillText: poster.offerPillText,
          primaryCtaLabel: poster.primaryCtaLabel,
          primaryCtaHref: poster.primaryCtaHref,
          secondaryCtaLabel: poster.secondaryCtaLabel,
          secondaryCtaHref: poster.secondaryCtaHref,
          imageUrl: poster.imageUrl,
          posterTheme: poster.posterTheme,
          overlayOpacity: poster.overlayOpacity,
          textAlignment: poster.textAlignment,
          showServiceCards: poster.showServiceCards,
        },
        create: {
          id: poster.id,
          isActive: poster.isActive,
          sortOrder: idx,
          badge: poster.badge,
          headlineLine1: poster.headlineLine1,
          headlineLine2: poster.headlineLine2,
          description: poster.description,
          offerPillText: poster.offerPillText,
          primaryCtaLabel: poster.primaryCtaLabel,
          primaryCtaHref: poster.primaryCtaHref,
          secondaryCtaLabel: poster.secondaryCtaLabel,
          secondaryCtaHref: poster.secondaryCtaHref,
          imageUrl: poster.imageUrl,
          posterTheme: poster.posterTheme,
          overlayOpacity: poster.overlayOpacity,
          textAlignment: poster.textAlignment,
          showServiceCards: poster.showServiceCards,
        },
      });
    }

    const existingOrdersCount = await prisma.order.count();
    if (existingOrdersCount === 0) {
      for (const order of INITIAL_ORDERS) {
        await prisma.order.create({
          data: {
            id: order.id,
            orderNumber: order.orderNumber,
            createdAt: new Date(order.createdAt),
            channel: order.channel,
            fulfillmentMode: order.fulfillmentMode,
            status: order.status,
            paymentMethod: order.paymentMethod,
            paymentStatus: order.paymentStatus,
            customerName: order.customerName,
            customerPhone: order.customerPhone,
            locationName: order.locationName,
            addressLine: order.addressLine,
            distanceKm: order.distanceKm,
            promisedEta: order.promisedEta,
            pickupOtp: order.pickupOtp ?? null,
            deliveryOtp: order.deliveryOtp ?? null,
            riderName: order.riderName ?? null,
            couponCode: order.couponCode ?? null,
            mrpTotalPaise: order.mrpTotalPaise,
            itemDiscountTotalPaise: order.itemDiscountTotalPaise,
            couponDiscountTotalPaise: order.couponDiscountTotalPaise,
            deliveryFeePaise: order.deliveryFeePaise,
            grandTotalPaise: order.grandTotalPaise,
            items: {
              create: order.items.map((item) => ({
                variantId: item.variantId,
                productId: item.productId,
                productTitle: item.productTitle,
                sku: item.sku,
                colorName: item.colorName,
                sizeLabel: item.sizeLabel,
                image: item.image,
                quantity: item.quantity,
                mrpPaise: item.mrpPaise,
                unitPriceAfterItemDiscountPaise:
                  item.unitPriceAfterItemDiscountPaise,
                isPremiumDiscount: item.isPremiumDiscount,
                couponDiscountPaise: item.couponDiscountPaise,
                lineFinalTotalPaise: item.lineFinalTotalPaise,
              })),
            },
          },
        });
      }
    }

    const existingExchangesCount = await prisma.exchangeRequest.count();
    if (existingExchangesCount === 0) {
      for (const ex of INITIAL_EXCHANGES) {
        await prisma.exchangeRequest.create({
          data: {
            id: ex.id,
            orderNumber: ex.orderNumber,
            sku: ex.sku,
            productTitle: ex.productTitle,
            currentSize: ex.currentSize,
            requestedSize: ex.requestedSize,
            reason: ex.reason,
            handoverMode: ex.handoverMode,
            notes: ex.notes,
            status: ex.status,
            createdAt: new Date(ex.createdAt),
          },
        });
      }
    }

    const existingMovementsCount = await prisma.inventoryMovement.count();
    if (existingMovementsCount === 0) {
      for (const mov of INITIAL_MOVEMENTS) {
        await prisma.inventoryMovement.create({
          data: {
            id: mov.id,
            sku: mov.sku,
            productTitle: mov.productTitle,
            delta: mov.delta,
            reason: mov.reason,
            note: mov.note,
            createdAt: new Date(mov.createdAt),
          },
        });
      }
    }

    await prisma.staffAccount.upsert({
      where: { identifier: "mihir@msquare.in" },
      update: { name: "Mihir Patel", phone: "7990229498", isActive: true },
      create: {
        identifier: "mihir@msquare.in",
        phone: "7990229498",
        name: "Mihir Patel",
        role: "ADMIN",
        isActive: true,
      },
    });

    await prisma.staffAccount.upsert({
      where: { identifier: "meet@msquare.in" },
      update: { name: "Meet Patel", phone: "8849905718", isActive: true },
      create: {
        identifier: "meet@msquare.in",
        phone: "8849905718",
        name: "Meet Patel",
        role: "ADMIN",
        isActive: true,
      },
    });

    const [productCount, variantCount, orderCount] = await Promise.all([
      prisma.product.count(),
      prisma.productVariant.count(),
      prisma.order.count(),
    ]);
    console.log(
      `Seeded cleanly: ${productCount} products, ${variantCount} variants, ${orderCount} orders.`
    );
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
