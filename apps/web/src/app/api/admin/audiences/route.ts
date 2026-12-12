import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/admin-guard";
import { getPrisma } from "@/lib/prisma";

export async function PATCH(req: Request) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json()) as { slug?: string };
    const slug = body.slug?.trim();
    if (!slug) {
      return NextResponse.json(
        { ok: false, error: "Audience slug is required." },
        { status: 400 }
      );
    }

    const prisma = getPrisma();
    const current = await prisma.audience.findUnique({ where: { slug } });
    if (!current) {
      return NextResponse.json(
        { ok: false, error: "Audience not found." },
        { status: 404 }
      );
    }

    const updated = await prisma.audience.update({
      where: { slug },
      data: { isActive: !current.isActive },
    });

    return NextResponse.json({ ok: true, audience: updated });
  } catch (error) {
    console.error("Audience toggle error:", error);
    return NextResponse.json(
      { ok: false, error: "Could not update audience status." },
      { status: 500 }
    );
  }
}
