import { NextResponse } from "next/server";
import { confirmRazorpayOrderPaid } from "@/lib/checkout-service";
import {
  isRazorpayConfigured,
  verifyRazorpayPaymentSignature,
} from "@/lib/razorpay-helpers";

export async function POST(req: Request) {
  if (!isRazorpayConfigured()) {
    return NextResponse.json(
      { ok: false, error: "Razorpay keys are not configured on the server." },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json()) as {
      razorpayOrderId?: string;
      razorpayPaymentId?: string;
      razorpaySignature?: string;
    };

    const razorpayOrderId = body.razorpayOrderId?.trim() ?? "";
    const razorpayPaymentId = body.razorpayPaymentId?.trim() ?? "";
    const razorpaySignature = body.razorpaySignature?.trim() ?? "";

    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return NextResponse.json(
        { ok: false, error: "Missing Razorpay payment confirmation fields." },
        { status: 400 }
      );
    }

    const valid = verifyRazorpayPaymentSignature({
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    });

    if (!valid) {
      return NextResponse.json(
        { ok: false, error: "Razorpay signature verification failed." },
        { status: 400 }
      );
    }

    const { order } = await confirmRazorpayOrderPaid({
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    });

    if (!order) {
      return NextResponse.json(
        { ok: false, error: "Matching order not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, order });
  } catch (error) {
    console.error("Razorpay verify error:", error);
    return NextResponse.json(
      { ok: false, error: "Could not verify Razorpay payment." },
      { status: 500 }
    );
  }
}
