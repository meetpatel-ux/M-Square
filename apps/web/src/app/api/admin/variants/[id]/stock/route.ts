import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/admin-guard";
import { getPrisma } from "@/lib/prisma";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    const { id: variantId } = await context.params;
    const body = (await req.json()) as {
      newStockOnHand?: number;
      note?: string;
    };

    const nextStock = Math.max(0, Math.round(Number(body.newStockOnHand ?? 0)));
    const prisma = getPrisma();

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.productVariant.findUnique({
        where: { id: variantId },
        include: { product: { select: { title: true } } },
      });
      if (!existing) return null;

      const delta = nextStock - existing.stockOnHand;
      const updated = await tx.productVariant.update({
        where: { id: variantId },
        data: { stockOnHand: nextStock },
      });

      const movement = await tx.inventoryMovement.create({
        data: {
          variantId: existing.id,
          sku: existing.sku,
          productTitle: existing.product.title,
          delta,
          reason: delta >= 0 ? "RESTOCK" : "MANUAL_ADJUST",
          note:
            body.note?.trim() ||
            `Admin stock sync by ${auth.session.staffName}`,
        },
      });

      return { updated, movement };
    });

    if (!result) {
      return NextResponse.json(
        { ok: false, error: "Variant not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ok: true,
      variantId: result.updated.id,
      stockOnHand: result.updated.stockOnHand,
      movement: {
        id: result.movement.id,
        sku: result.movement.sku,
        productTitle: result.movement.productTitle,
        delta: result.movement.delta,
        reason: result.movement.reason,
        note: result.movement.note,
        createdAt: result.movement.createdAt.toISOString(),
      },
    });
  } catch (error) {
    console.error("Stock adjust error:", error);
    return NextResponse.json(
      { ok: false, error: "Could not adjust stock." },
      { status: 500 }
    );
  }
}
