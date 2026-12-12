import { NextResponse } from "next/server";
import {
  confirmRazorpayOrderPaid,
  releaseFailedRazorpayOrder,
} from "@/lib/checkout-service";
import { verifyRazorpayWebhookSignature } from "@/lib/razorpay-helpers";

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
      };
    };
    order?: {
      entity?: {
        id?: string;
      };
    };
  };
}

export async function POST(req: Request) {
  const hasSecret = Boolean(
    process.env.RAZORPAY_WEBHOOK_SECRET?.trim() ||
      process.env.RAZORPAY_KEY_SECRET?.trim()
  );

  if (!hasSecret) {
    return NextResponse.json(
      { ok: false, error: "Webhook secret is not configured." },
      { status: 503 }
    );
  }

  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-razorpay-signature")?.trim() ?? "";

    if (!signature) {
      return NextResponse.json(
        { ok: false, error: "Missing x-razorpay-signature header." },
        { status: 400 }
      );
    }

    if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
      return NextResponse.json(
        { ok: false, error: "Invalid Razorpay webhook signature." },
        { status: 401 }
      );
    }

    const eventData = JSON.parse(rawBody) as RazorpayWebhookPayload;
    const event = eventData.event;
    const paymentEntity = eventData.payload?.payment?.entity;
    const orderEntity = eventData.payload?.order?.entity;
    const razorpayOrderId = paymentEntity?.order_id || orderEntity?.id;

    if (!razorpayOrderId) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    if (event === "payment.captured" || event === "order.paid") {
      await confirmRazorpayOrderPaid({
        razorpayOrderId,
        razorpayPaymentId: paymentEntity?.id ?? `webhook_${Date.now()}`,
        razorpaySignature: signature,
      });
    } else if (event === "payment.failed") {
      await releaseFailedRazorpayOrder({ razorpayOrderId });
    }

    return NextResponse.json({ ok: true, received: event });
  } catch (error) {
    console.error("Razorpay webhook error:", error);
    return NextResponse.json(
      { ok: false, error: "Webhook processing failed." },
      { status: 500 }
    );
  }
}
