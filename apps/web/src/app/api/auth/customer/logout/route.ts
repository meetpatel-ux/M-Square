import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { CUSTOMER_COOKIE_NAME } from "@/lib/auth-session";
import { getAuth } from "@/lib/better-auth";

export async function POST() {
  try {
    const reqHeaders = await headers();
    await getAuth().api.signOut({ headers: reqHeaders });
  } catch {
    // ignore if signed in solely via Mobile OTP cookie
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.delete(CUSTOMER_COOKIE_NAME);
  return res;
}
