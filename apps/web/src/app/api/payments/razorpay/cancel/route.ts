import { NextResponse } from "next/server";
import { releaseFailedRazorpayOrder } from "@/lib/checkout-service";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      orderId?: string;
      razorpayOrderId?: string;
    };

    if (!body.orderId && !body.razorpayOrderId) {
      return NextResponse.json(
        { ok: false, error: "Order reference is required." },
        { status: 400 }
      );
    }

    await releaseFailedRazorpayOrder({
      orderId: body.orderId,
      razorpayOrderId: body.razorpayOrderId,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Razorpay cancel release error:", error);
    return NextResponse.json(
      { ok: false, error: "Could not cancel reserved order." },
      { status: 500 }
    );
  }
}
