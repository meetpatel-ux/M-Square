import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createAdminToken,
  verifyAdminCredentials,
} from "@/lib/auth-session";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      identifier?: string;
      passcode?: string;
    };

    const ip = getClientIp(req);
    const idKey = (body.identifier ?? "").trim().toLowerCase().slice(0, 64);
    const rate = await checkRateLimit(
      `admin:login:${ip}:${idKey}`,
      8,
      15 * 60 * 1000
    );

    if (!rate.allowed) {
      return NextResponse.json(
        {
          ok: false,
          error: `Too many login attempts. Wait ${rate.retryAfterSeconds}s and retry.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    const verified = await verifyAdminCredentials(
      body.identifier ?? "",
      body.passcode ?? ""
    );

    if (!verified) {
      return NextResponse.json(
        { ok: false, error: "Invalid staff credentials." },
        { status: 401 }
      );
    }

    const token = createAdminToken(verified.staffName, verified.identifier);
    const res = NextResponse.json({
      ok: true,
      admin: {
        staffName: verified.staffName,
        identifier: verified.identifier,
        role: "ADMIN",
      },
    });

    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 12 * 60 * 60,
    });

    return res;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Malformed request." },
      { status: 400 }
    );
  }
}
