import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const prisma = getPrisma();
    const [products, variants, orders] = await Promise.all([
      prisma.product.count(),
      prisma.productVariant.count(),
      prisma.order.count(),
    ]);

    return NextResponse.json({
      ok: true,
      db: "connected",
      counts: {
        products,
        variants,
        orders,
      },
    });
  } catch (error) {
    console.error("Health check error:", error);
    return NextResponse.json(
      { ok: false, db: "error" },
      { status: 500 }
    );
  }
}
