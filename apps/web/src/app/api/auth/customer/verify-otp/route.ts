import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  createCustomerToken,
  CUSTOMER_COOKIE_NAME,
  OTP_CHALLENGE_COOKIE,
  verifyOtpChallengeToken,
} from "@/lib/auth-session";
import { getPrisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      phone?: string;
      name?: string;
      otp?: string;
    };
    const cleanPhone = (body.phone ?? "").replace(/\D/g, "").slice(-10);
    const otp = (body.otp ?? "").trim();
    const submittedName = (body.name ?? "").trim();

    if (cleanPhone.length !== 10 || otp.length !== 6) {
      return NextResponse.json(
        { ok: false, error: "Valid 10-digit phone and 6-digit OTP required." },
        { status: 400 }
      );
    }

    const verifyLimit = await checkRateLimit(
      `otp:verify:${cleanPhone}`,
      6,
      10 * 60 * 1000
    );
    if (!verifyLimit.allowed) {
      return NextResponse.json(
        {
          ok: false,
          error: `Too many invalid attempts. Request a new OTP in ${verifyLimit.retryAfterSeconds}s.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(verifyLimit.retryAfterSeconds) },
        }
      );
    }

    const cookieStore = await cookies();
    const challenge = cookieStore.get(OTP_CHALLENGE_COOKIE)?.value;
    if (!verifyOtpChallengeToken(challenge, cleanPhone, otp)) {
      return NextResponse.json(
        { ok: false, error: "Invalid or expired OTP." },
        { status: 401 }
      );
    }

    const prisma = getPrisma();
    const existing = await prisma.customerAccount.findUnique({
      where: { phone: cleanPhone },
    });

    const resolvedName =
      submittedName || existing?.name || "M Square Customer";

    const account = await prisma.customerAccount.upsert({
      where: { phone: cleanPhone },
      update: {
        name: resolvedName,
      },
      create: {
        phone: cleanPhone,
        name: resolvedName,
      },
    });

    const formattedPhone = `+91 ${cleanPhone}`;
    const token = createCustomerToken(account.name, formattedPhone);

    const res = NextResponse.json({
      ok: true,
      customer: {
        name: account.name,
        phone: formattedPhone,
        defaultLocationId: account.defaultLocationId,
        defaultAddress: account.defaultAddress,
        role: "CUSTOMER",
      },
    });

    res.cookies.delete(OTP_CHALLENGE_COOKIE);
    res.cookies.set(CUSTOMER_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 30 * 24 * 60 * 60,
    });

    return res;
  } catch (error) {
    console.error("Verify OTP error:", error);
    return NextResponse.json(
      { ok: false, error: "Invalid request." },
      { status: 400 }
    );
  }
}
