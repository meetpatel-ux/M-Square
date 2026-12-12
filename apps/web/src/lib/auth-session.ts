import crypto from "crypto";
import { cookies, headers } from "next/headers";
import { getAuth } from "@/lib/better-auth";
import { getPrisma } from "@/lib/prisma";

export const ADMIN_COOKIE_NAME = "msq_admin_session";
export const CUSTOMER_COOKIE_NAME = "msq_customer_session";
export const OTP_CHALLENGE_COOKIE = "msq_otp_challenge";

const AUTH_SECRET =
  process.env.MSQUARE_AUTH_SECRET ||
  "msquare-chikhli-local-auth-secret-v1-2026";

export interface AdminSession {
  staffName: string;
  identifier: string;
  role: "ADMIN";
  exp: number;
}

export interface CustomerSession {
  name: string;
  phone: string;
  email?: string | null;
  image?: string | null;
  userId?: string | null;
  defaultLocationId?: string | null;
  defaultAddress?: string | null;
  authMethod?: "MOBILE_OTP" | "GOOGLE_OR_EMAIL";
  role: "CUSTOMER";
  exp: number;
}

interface OtpChallenge {
  phone: string;
  otpHash: string;
  exp: number;
}

function signPayload(payloadBase64: string): string {
  return crypto
    .createHmac("sha256", AUTH_SECRET)
    .update(payloadBase64)
    .digest("base64url");
}

function encodeSignedToken<T extends object>(payload: T): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sig = signPayload(encoded);
  return `${encoded}.${sig}`;
}

function decodeSignedToken<T extends { exp: number }>(
  token: string | undefined
): T | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, providedSig] = token.split(".");
  if (!encoded || !providedSig) return null;

  const expectedSig = signPayload(encoded);
  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as T;
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function hashOtp(phone: string, otp: string): string {
  return crypto
    .createHmac("sha256", AUTH_SECRET)
    .update(`${phone}:${otp}`)
    .digest("hex");
}

export function createOtpChallengeToken(phone: string, otp: string): string {
  return encodeSignedToken<OtpChallenge>({
    phone,
    otpHash: hashOtp(phone, otp),
    exp: Date.now() + 10 * 60 * 1000,
  });
}

export function verifyOtpChallengeToken(
  token: string | undefined,
  phone: string,
  otp: string
): boolean {
  const challenge = decodeSignedToken<OtpChallenge>(token);
  if (!challenge || challenge.phone !== phone) return false;
  const expected = Buffer.from(challenge.otpHash, "utf8");
  const actual = Buffer.from(hashOtp(phone, otp), "utf8");
  return (
    expected.length === actual.length && crypto.timingSafeEqual(expected, actual)
  );
}

export function createAdminToken(staffName: string, identifier: string): string {
  return encodeSignedToken<AdminSession>({
    staffName,
    identifier,
    role: "ADMIN",
    exp: Date.now() + 12 * 60 * 60 * 1000,
  });
}

export function createCustomerToken(name: string, phone: string): string {
  return encodeSignedToken<CustomerSession>({
    name,
    phone,
    role: "CUSTOMER",
    exp: Date.now() + 30 * 24 * 60 * 60 * 1000,
  });
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE_NAME)?.value;
  const session = decodeSignedToken<AdminSession>(token);
  return session?.role === "ADMIN" ? session : null;
}

export async function getCustomerSession(): Promise<CustomerSession | null> {
  const store = await cookies();
  const token = store.get(CUSTOMER_COOKIE_NAME)?.value;
  const otpSession = decodeSignedToken<CustomerSession>(token);

  if (otpSession?.role === "CUSTOMER") {
    try {
      const cleanPhone = otpSession.phone.replace(/\D/g, "").slice(-10);
      if (cleanPhone.length === 10) {
        const prisma = getPrisma();
        const profile = await prisma.customerAccount.findUnique({
          where: { phone: cleanPhone },
        });
        if (profile) {
          return {
            ...otpSession,
            name: profile.name,
            email: profile.email ?? null,
            userId: profile.userId ?? null,
            defaultLocationId: profile.defaultLocationId ?? null,
            defaultAddress: profile.defaultAddress ?? null,
            authMethod: "MOBILE_OTP",
          };
        }
      }
    } catch {
      // ignore transient DB read issues
    }
    return { ...otpSession, authMethod: "MOBILE_OTP" };
  }

  try {
    const reqHeaders = await headers();
    const baSession = await getAuth().api.getSession({
      headers: reqHeaders,
    });
    if (baSession?.user) {
      const user = baSession.user;
      const prisma = getPrisma();
      const profile = await prisma.customerAccount.upsert({
        where: { email: user.email },
        update: {
          userId: user.id,
        },
        create: {
          userId: user.id,
          email: user.email,
          name: user.name || "M Square Customer",
        },
      });

      const formattedPhone = profile.phone ? `+91 ${profile.phone}` : "";
      return {
        name: profile.name || user.name,
        phone: formattedPhone,
        email: user.email,
        image: user.image ?? null,
        userId: user.id,
        defaultLocationId: profile.defaultLocationId ?? null,
        defaultAddress: profile.defaultAddress ?? null,
        authMethod: "GOOGLE_OR_EMAIL",
        role: "CUSTOMER",
        exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
      };
    }
  } catch {
    // ignore Better Auth read failure when unauthenticated
  }

  return null;
}

export function hashStaffPassword(plain: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(plain, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyStaffPassword(plain: string, storedHash: string): boolean {
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, hexDigest] = parts;
  if (!salt || !hexDigest) return false;

  const expected = Buffer.from(hexDigest, "hex");
  const derived = crypto.scryptSync(plain, salt, 64);
  return (
    expected.length === derived.length &&
    crypto.timingSafeEqual(expected, derived)
  );
}

export async function verifyAdminCredentials(
  identifierInput: string,
  passcodeInput: string
): Promise<{ staffName: string; identifier: string } | null> {
  const normalizedId = identifierInput.trim().toLowerCase().replace(/^\+91/, "");
  const cleanPhone = normalizedId.replace(/\D/g, "").slice(-10);
  const trimmedPass = passcodeInput.trim();
  if (!normalizedId || !trimmedPass) return null;

  try {
    const prisma = getPrisma();
    const staff = await prisma.staffAccount.findFirst({
      where: {
        isActive: true,
        OR: [
          { identifier: normalizedId },
          ...(cleanPhone.length === 10 ? [{ phone: cleanPhone }] : []),
        ],
      },
    });

    if (staff) {
      if (staff.passwordHash) {
        const ok = verifyStaffPassword(trimmedPass, staff.passwordHash);
        return ok
          ? { staffName: staff.name, identifier: staff.identifier }
          : null;
      }

      const envPass = process.env.MSQUARE_ADMIN_PASSCODE || "MSquare@2026";
      const a = Buffer.from(trimmedPass, "utf8");
      const b = Buffer.from(envPass, "utf8");
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
        return { staffName: staff.name, identifier: staff.identifier };
      }
      return null;
    }
  } catch (err) {
    console.error("Staff lookup warning, checking env admin:", err);
  }

  // Fallback for primary admin email if not yet seeded as a DB row
  const expectedPasscode =
    process.env.MSQUARE_ADMIN_PASSCODE || "MSquare@2026";
  const authorizedStaff: Record<string, string> = {
    "7990229498": "Mihir Patel",
    "8849905718": "Meet Patel",
    "admin@msquare.in": "M Square Admin",
    "mihir@msquare.in": "Mihir Patel",
    "meet@msquare.in": "Meet Patel",
  };

  const staffName = authorizedStaff[normalizedId];
  if (!staffName) return null;

  const a = Buffer.from(trimmedPass, "utf8");
  const b = Buffer.from(expectedPasscode, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  return { staffName, identifier: normalizedId };
}
