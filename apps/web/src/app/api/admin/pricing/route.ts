import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/admin-guard";
import { getPrisma } from "@/lib/prisma";
import { DiscountType } from "@/lib/types";

type PricingActionBody =
  | {
      action: "UPDATE_VARIANT";
      variantId: string;
      baseSellingPricePaise: number;
      discountType: DiscountType;
      discountValue: number;
      isPremiumDiscount: boolean;
    }
  | {
      action: "TOGGLE_SCHEDULE";
      scheduleId: string;
    }
  | {
      action: "UPDATE_DELIVERY_SLAB";
      slabId: string;
      baseFeePaise: number;
      maxFeePaise: number;
    }
  | {
      action: "UPDATE_FREE_THRESHOLD";
      freeAbovePaise: number;
    };

export async function PATCH(req: Request) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json()) as PricingActionBody;
    const prisma = getPrisma();

    if (body.action === "UPDATE_VARIANT") {
      const discountType: DiscountType =
        body.discountType === "PERCENT" || body.discountType === "FLAT"
          ? body.discountType
          : "NONE";

      const updated = await prisma.productVariant.update({
        where: { id: body.variantId },
        data: {
          baseSellingPricePaise: Math.max(
            100,
            Math.round(Number(body.baseSellingPricePaise))
          ),
          discountType,
          discountValue:
            discountType === "NONE"
              ? 0
              : Math.max(0, Math.round(Number(body.discountValue))),
          isPremiumDiscount: Boolean(body.isPremiumDiscount),
        },
      });
      return NextResponse.json({ ok: true, variant: updated });
    }

    if (body.action === "TOGGLE_SCHEDULE") {
      const current = await prisma.priceSchedule.findUnique({
        where: { id: body.scheduleId },
      });
      if (!current) {
        return NextResponse.json(
          { ok: false, error: "Price schedule not found." },
          { status: 404 }
        );
      }
      const updated = await prisma.priceSchedule.update({
        where: { id: body.scheduleId },
        data: { isActive: !current.isActive },
      });
      return NextResponse.json({ ok: true, schedule: updated });
    }

    if (body.action === "UPDATE_DELIVERY_SLAB") {
      const updated = await prisma.deliverySlab.update({
        where: { id: body.slabId },
        data: {
          baseFeePaise: Math.max(0, Math.round(Number(body.baseFeePaise))),
          maxFeePaise: Math.max(0, Math.round(Number(body.maxFeePaise))),
        },
      });
      return NextResponse.json({ ok: true, slab: updated });
    }

    if (body.action === "UPDATE_FREE_THRESHOLD") {
      const updated = await prisma.storeConfig.upsert({
        where: { id: "default" },
        update: {
          freeDeliveryAbovePaise: Math.max(
            0,
            Math.round(Number(body.freeAbovePaise))
          ),
        },
        create: {
          id: "default",
          freeDeliveryAbovePaise: Math.max(
            0,
            Math.round(Number(body.freeAbovePaise))
          ),
        },
      });
      return NextResponse.json({
        ok: true,
        freeAbovePaise: updated.freeDeliveryAbovePaise,
      });
    }

    return NextResponse.json(
      { ok: false, error: "Unsupported pricing action." },
      { status: 400 }
    );
  } catch (error) {
    console.error("Pricing update error:", error);
    return NextResponse.json(
      { ok: false, error: "Could not save pricing configuration." },
      { status: 500 }
    );
  }
}
