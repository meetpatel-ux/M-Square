import { NextResponse } from "next/server";
import { getAdminSession, getCustomerSession } from "@/lib/auth-session";
import { isGoogleAuthConfigured } from "@/lib/better-auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const [admin, customer] = await Promise.all([
    getAdminSession(),
    getCustomerSession(),
  ]);

  return NextResponse.json({
    admin,
    customer,
    googleEnabled: isGoogleAuthConfigured(),
  });
}
