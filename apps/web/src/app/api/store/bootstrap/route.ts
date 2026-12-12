import { NextResponse } from "next/server";
import { getAdminSession, getCustomerSession } from "@/lib/auth-session";
import {
  getAdminScopedOps,
  getPublicStoreSnapshot,
} from "@/lib/store-repository";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [publicData, adminSession, customerSession] = await Promise.all([
      getPublicStoreSnapshot(),
      getAdminSession(),
      getCustomerSession(),
    ]);

    let ops = null;
    if (adminSession) {
      ops = await getAdminScopedOps();
    } else if (customerSession) {
      ops = await getAdminScopedOps({
        phone: customerSession.phone,
        email: customerSession.email ?? undefined,
      });
    }

    return NextResponse.json({
      ok: true,
      ...publicData,
      ops,
    });
  } catch (error) {
    console.error("Store bootstrap error:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to load store data." },
      { status: 500 }
    );
  }
}
