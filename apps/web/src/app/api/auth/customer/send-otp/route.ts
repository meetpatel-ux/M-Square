import { NextResponse } from "next/server";
import {
  createOtpChallengeToken,
  OTP_CHALLENGE_COOKIE,
} from "@/lib/auth-session";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { dispatchOtpSms } from "@/lib/sms-otp";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { phone?: string };
    const cleanPhone = (body.phone ?? "").replace(/\D/g, "").slice(-10);

    if (cleanPhone.length !== 10) {
      return NextResponse.json(
        { ok: false, error: "Enter a valid 10-digit mobile number." },
        { status: 400 }
      );
    }

    const ip = getClientIp(req);
    const [phoneLimit, ipLimit] = await Promise.all([
      checkRateLimit(`otp:phone:${cleanPhone}`, 3, 10 * 60 * 1000),
      checkRateLimit(`otp:ip:${ip}`, 10, 10 * 60 * 1000),
    ]);

    if (!phoneLimit.allowed || !ipLimit.allowed) {
      const retry = !phoneLimit.allowed
        ? phoneLimit.retryAfterSeconds
        : ipLimit.retryAfterSeconds;
      return NextResponse.json(
        {
          ok: false,
          error: `Too many OTP requests. Wait ${retry}s before requesting again.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(retry) },
        }
      );
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const delivery = await dispatchOtpSms(cleanPhone, otp);
    const challengeToken = createOtpChallengeToken(cleanPhone, otp);

    const res = NextResponse.json({
      ok: true,
      phone: cleanPhone,
      mode: delivery.mode,
      provider: delivery.provider,
      ...(delivery.mode === "PREVIEW" ? { demoOtp: otp } : {}),
    });

    res.cookies.set(OTP_CHALLENGE_COOKIE, challengeToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 10 * 60,
    });

    return res;
  } catch (error) {
    console.error("Send OTP error:", error);
    return NextResponse.json(
      { ok: false, error: "Could not send OTP right now." },
      { status: 500 }
    );
  }
}
