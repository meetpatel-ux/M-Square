import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      orderNumber?: string;
      sku?: string;
      productTitle?: string;
      currentSize?: string;
      requestedSize?: string;
      reason?: "SIZE_ISSUE" | "DEFECTIVE";
      handoverMode?: "WAREHOUSE_DROP" | "RIDER_PICKUP";
      notes?: string;
    };

    const orderNumber = body.orderNumber?.trim();
    const sku = body.sku?.trim();
    const productTitle = body.productTitle?.trim();
    const requestedSize = body.requestedSize?.trim();

    if (!orderNumber || !sku || !productTitle || !requestedSize) {
      return NextResponse.json(
        { ok: false, error: "Order number, item, and requested size are required." },
        { status: 400 }
      );
    }

    const prisma = getPrisma();
    const linkedOrder = await prisma.order.findUnique({
      where: { orderNumber },
      select: { id: true },
    });

    const created = await prisma.exchangeRequest.create({
      data: {
        orderId: linkedOrder?.id ?? null,
        orderNumber,
        sku,
        productTitle,
        currentSize: body.currentSize?.trim() || "Standard",
        requestedSize,
        reason: body.reason === "DEFECTIVE" ? "DEFECTIVE" : "SIZE_ISSUE",
        handoverMode:
          body.handoverMode === "RIDER_PICKUP"
            ? "RIDER_PICKUP"
            : "WAREHOUSE_DROP",
        notes: body.notes?.trim() || "Customer portal request",
        status: "REQUESTED",
      },
    });

    return NextResponse.json({
      ok: true,
      exchange: {
        id: created.id,
        orderNumber: created.orderNumber,
        sku: created.sku,
        productTitle: created.productTitle,
        currentSize: created.currentSize,
        requestedSize: created.requestedSize,
        reason: created.reason === "DEFECTIVE" ? "DEFECTIVE" : "SIZE_ISSUE",
        handoverMode:
          created.handoverMode === "RIDER_PICKUP"
            ? "RIDER_PICKUP"
            : "WAREHOUSE_DROP",
        notes: created.notes,
        status: "REQUESTED" as const,
        createdAt: created.createdAt.toISOString(),
      },
    });
  } catch (error) {
    console.error("Exchange submit error:", error);
    return NextResponse.json(
      { ok: false, error: "Could not submit exchange request." },
      { status: 500 }
    );
  }
}
