import { NextResponse } from "next/server";
import { getCustomerSession } from "@/lib/auth-session";
import {
  computeAuthoritativeQuote,
  InsufficientStockError,
  reservePendingRazorpayOrder,
} from "@/lib/checkout-service";
import {
  createRazorpayClient,
  getRazorpayKeyId,
  isRazorpayConfigured,
} from "@/lib/razorpay-helpers";
import { CartItem, FulfillmentMode } from "@/lib/types";

export async function POST(req: Request) {
  if (!isRazorpayConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        code: "RAZORPAY_NOT_CONFIGURED",
        error:
          "Razorpay API keys (RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET) are not configured on the server yet. Choose Cash on Delivery / Counter Pay or add your Razorpay keys in Vercel.",
      },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json()) as {
      customerName?: string;
      customerPhone?: string;
      addressLine?: string;
      fulfillmentMode?: FulfillmentMode;
      locationId?: string;
      couponCode?: string | null;
      cartItems?: CartItem[];
    };

    const customerName = body.customerName?.trim() ?? "";
    const customerPhone = body.customerPhone?.trim() ?? "";
    const fulfillmentMode: FulfillmentMode =
      body.fulfillmentMode === "WAREHOUSE_PICKUP"
        ? "WAREHOUSE_PICKUP"
        : "LOCAL_DELIVERY";
    const addressLine = body.addressLine?.trim() ?? "";
    const locationId = body.locationId || "loc-chikhli-hq";
    const cartItems = Array.isArray(body.cartItems) ? body.cartItems : [];

    if (!customerName || customerPhone.replace(/\D/g, "").length < 10) {
      return NextResponse.json(
        { ok: false, error: "Valid name and 10-digit mobile number are required." },
        { status: 400 }
      );
    }

    if (fulfillmentMode === "LOCAL_DELIVERY" && !addressLine) {
      return NextResponse.json(
        { ok: false, error: "Delivery address is required." },
        { status: 400 }
      );
    }

    if (cartItems.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Your bag is empty." },
        { status: 400 }
      );
    }

    const { quote, location } = await computeAuthoritativeQuote({
      cartItems,
      couponCode: body.couponCode ?? null,
      fulfillmentMode,
      locationId,
    });

    if (quote.lines.length === 0 || quote.grandTotalPaise < 100) {
      return NextResponse.json(
        { ok: false, error: "Invalid bag total for Razorpay UPI checkout." },
        { status: 400 }
      );
    }

    const orderNumber = `MSQ-2026-${Math.floor(1050 + Math.random() * 8900)}`;
    const razorpay = createRazorpayClient();

    const rzpOrder = await razorpay.orders.create({
      amount: quote.grandTotalPaise,
      currency: "INR",
      receipt: orderNumber,
      notes: {
        orderNumber,
        customerPhone: customerPhone.slice(-10),
        fulfillmentMode,
        locationName: location.name,
      },
    });

    const customerSession = await getCustomerSession();
    const { order } = await reservePendingRazorpayOrder({
      orderNumber,
      razorpayOrderId: rzpOrder.id,
      customerName,
      customerPhone,
      customerEmail: customerSession?.email ?? null,
      addressLine,
      fulfillmentMode,
      location,
      quote,
    });

    return NextResponse.json({
      ok: true,
      keyId: getRazorpayKeyId(),
      orderId: order.id,
      orderNumber: order.orderNumber,
      razorpayOrderId: rzpOrder.id,
      amountPaise: quote.grandTotalPaise,
      currency: "INR",
    });
  } catch (error) {
    if (error instanceof InsufficientStockError) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 409 }
      );
    }
    console.error("Razorpay create-order error:", error);
    return NextResponse.json(
      { ok: false, error: "Could not initialize Razorpay checkout." },
      { status: 500 }
    );
  }
}
