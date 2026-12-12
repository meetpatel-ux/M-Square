import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/admin-guard";
import { getPrisma } from "@/lib/prisma";
import { mapOrderRow } from "@/lib/store-repository";
import { OrderStatus } from "@/lib/types";

const VALID_STATUSES = new Set<OrderStatus>([
  "CONFIRMED",
  "PACKING",
  "READY_FOR_PICKUP",
  "PICKED_UP",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
]);

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const body = (await req.json()) as
      | { action: "UPDATE_STATUS"; status: OrderStatus; riderName?: string }
      | { action: "VERIFY_PICKUP_OTP"; otpInput: string };

    const prisma = getPrisma();
    const existing = await prisma.order.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { ok: false, error: "Order not found." },
        { status: 404 }
      );
    }

    if (body.action === "VERIFY_PICKUP_OTP") {
      if (!existing.pickupOtp || existing.pickupOtp !== body.otpInput.trim()) {
        return NextResponse.json(
          { ok: false, error: "Invalid Chikhli Pickup OTP." },
          { status: 400 }
        );
      }

      const updated = await prisma.order.update({
        where: { id },
        data: {
          status: "PICKED_UP",
          paymentStatus: "PAID",
        },
        include: { items: true },
      });

      return NextResponse.json({ ok: true, order: mapOrderRow(updated) });
    }

    if (body.action === "UPDATE_STATUS") {
      if (!VALID_STATUSES.has(body.status)) {
        return NextResponse.json(
          { ok: false, error: "Invalid order status." },
          { status: 400 }
        );
      }

      const markPaid =
        body.status === "DELIVERED" || body.status === "PICKED_UP";

      const updated = await prisma.order.update({
        where: { id },
        data: {
          status: body.status,
          ...(body.riderName !== undefined && { riderName: body.riderName }),
          ...(markPaid && { paymentStatus: "PAID" }),
        },
        include: { items: true },
      });

      return NextResponse.json({ ok: true, order: mapOrderRow(updated) });
    }

    return NextResponse.json(
      { ok: false, error: "Unsupported order action." },
      { status: 400 }
    );
  } catch (error) {
    console.error("Admin order update error:", error);
    return NextResponse.json(
      { ok: false, error: "Could not update order." },
      { status: 500 }
    );
  }
}
