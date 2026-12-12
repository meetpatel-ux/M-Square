import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { getPrisma } from "@/lib/prisma";

export function isGoogleAuthConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() &&
      process.env.GOOGLE_CLIENT_SECRET?.trim()
  );
}

function createBetterAuth() {
  const secret =
    process.env.BETTER_AUTH_SECRET ||
    process.env.MSQUARE_AUTH_SECRET ||
    "msquare-chikhli-local-auth-secret-v1-2026";

  const googleConfigured = isGoogleAuthConfigured();

  return betterAuth({
    basePath: "/api/customer-auth",
    secret,
    baseURL: process.env.BETTER_AUTH_URL?.trim() || undefined,
    trustedOrigins: [
      "http://localhost:3000",
      "https://m-square-gilt.vercel.app",
      "https://*.vercel.app",
      ...(process.env.NEXT_PUBLIC_SITE_URL
        ? [process.env.NEXT_PUBLIC_SITE_URL]
        : []),
    ],
    database: prismaAdapter(getPrisma(), {
      provider: "postgresql",
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 6,
    },
    ...(googleConfigured
      ? {
          socialProviders: {
            google: {
              clientId: process.env.GOOGLE_CLIENT_ID!.trim(),
              clientSecret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
            },
          },
        }
      : {}),
    session: {
      cookieCache: {
        enabled: true,
        maxAge: 5 * 60,
      },
    },
    plugins: [nextCookies()],
  });
}

let _auth: ReturnType<typeof createBetterAuth> | null = null;

export function getAuth() {
  if (!_auth) {
    _auth = createBetterAuth();
  }
  return _auth;
}
