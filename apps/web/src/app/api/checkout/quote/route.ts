import { NextResponse } from "next/server";
import { computeAuthoritativeQuote } from "@/lib/checkout-service";
import { CartItem, FulfillmentMode } from "@/lib/types";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      cartItems?: CartItem[];
      couponCode?: string | null;
      fulfillmentMode?: FulfillmentMode;
      locationId?: string;
    };

    const cartItems = Array.isArray(body.cartItems) ? body.cartItems : [];
    const fulfillmentMode: FulfillmentMode =
      body.fulfillmentMode === "WAREHOUSE_PICKUP"
        ? "WAREHOUSE_PICKUP"
        : "LOCAL_DELIVERY";
    const locationId = body.locationId || "loc-chikhli-hq";

    const result = await computeAuthoritativeQuote({
      cartItems,
      couponCode: body.couponCode ?? null,
      fulfillmentMode,
      locationId,
    });

    return NextResponse.json({
      ok: true,
      quote: result.quote,
      location: result.location,
    });
  } catch (error) {
    console.error("Quote error:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to calculate order quote." },
      { status: 500 }
    );
  }
}
