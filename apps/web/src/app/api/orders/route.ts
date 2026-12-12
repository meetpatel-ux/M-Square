import { NextResponse } from "next/server";
import { getAdminSession, getCustomerSession } from "@/lib/auth-session";
import {
  createOnlineOrderTransaction,
  InsufficientStockError,
} from "@/lib/checkout-service";
import { getAdminScopedOps } from "@/lib/store-repository";
import { CartItem, FulfillmentMode } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [adminSession, customerSession] = await Promise.all([
      getAdminSession(),
      getCustomerSession(),
    ]);

    if (adminSession) {
      const ops = await getAdminScopedOps();
      return NextResponse.json({ ok: true, ...ops });
    }

    if (customerSession) {
      const ops = await getAdminScopedOps({
        phone: customerSession.phone,
        email: customerSession.email ?? undefined,
      });
      return NextResponse.json({ ok: true, ...ops });
    }

    return NextResponse.json(
      { ok: false, error: "Sign in to view orders." },
      { status: 401 }
    );
  } catch (error) {
    console.error("Orders fetch error:", error);
    return NextResponse.json(
      { ok: false, error: "Could not load orders." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      customerName?: string;
      customerPhone?: string;
      addressLine?: string;
      fulfillmentMode?: FulfillmentMode;
      locationId?: string;
      couponCode?: string | null;
      paymentMethod?: "RAZORPAY_UPI" | "COD";
      cartItems?: CartItem[];
    };

    const customerName = body.customerName?.trim() ?? "";
    const customerPhone = body.customerPhone?.trim() ?? "";
    const fulfillmentMode: FulfillmentMode =
      body.fulfillmentMode === "WAREHOUSE_PICKUP"
        ? "WAREHOUSE_PICKUP"
        : "LOCAL_DELIVERY";
    const addressLine = body.addressLine?.trim() ?? "";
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

    if (body.paymentMethod === "RAZORPAY_UPI") {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Razorpay UPI orders must be created and verified via /api/payments/razorpay/*.",
        },
        { status: 400 }
      );
    }

    const customerSession = await getCustomerSession();
    const { order } = await createOnlineOrderTransaction({
      customerName,
      customerPhone,
      customerEmail: customerSession?.email ?? null,
      addressLine,
      fulfillmentMode,
      locationId: body.locationId || "loc-chikhli-hq",
      couponCode: body.couponCode ?? null,
      paymentMethod: "COD",
      cartItems,
    });

    return NextResponse.json({ ok: true, order });
  } catch (error) {
    if (error instanceof InsufficientStockError) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 409 }
      );
    }
    console.error("Create order error:", error);
    return NextResponse.json(
      { ok: false, error: "Could not place order. Please try again." },
      { status: 500 }
    );
  }
}
