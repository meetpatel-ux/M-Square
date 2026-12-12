import { getPrisma } from "@/lib/prisma";

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}

export async function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): Promise<{
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}> {
  try {
    const prisma = getPrisma();
    const now = new Date();
    const nextReset = new Date(now.getTime() + windowMs);

    const existing = await prisma.rateLimitEntry.findUnique({
      where: { key },
    });

    if (!existing || existing.resetAt <= now) {
      await prisma.rateLimitEntry.upsert({
        where: { key },
        update: { count: 1, resetAt: nextReset },
        create: { key, count: 1, resetAt: nextReset },
      });
      return {
        allowed: true,
        remaining: Math.max(0, limit - 1),
        retryAfterSeconds: Math.ceil(windowMs / 1000),
      };
    }

    if (existing.count >= limit) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((existing.resetAt.getTime() - now.getTime()) / 1000)
      );
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds,
      };
    }

    const updated = await prisma.rateLimitEntry.update({
      where: { key },
      data: { count: { increment: 1 } },
    });

    return {
      allowed: true,
      remaining: Math.max(0, limit - updated.count),
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((existing.resetAt.getTime() - now.getTime()) / 1000)
      ),
    };
  } catch (err) {
    console.error("Rate limit store error:", err);
    // Fail open on transient DB lock so valid customers aren't locked out
    return { allowed: true, remaining: limit, retryAfterSeconds: 60 };
  }
}
