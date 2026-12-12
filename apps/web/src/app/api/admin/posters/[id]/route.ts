import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/admin-guard";
import { getPrisma } from "@/lib/prisma";
import { HeroPoster } from "@/lib/types";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const updates = (await req.json()) as Partial<HeroPoster>;
    const prisma = getPrisma();

    const updated = await prisma.heroPoster.update({
      where: { id },
      data: {
        ...(updates.isActive !== undefined && { isActive: updates.isActive }),
        ...(updates.badge !== undefined && { badge: updates.badge }),
        ...(updates.headlineLine1 !== undefined && {
          headlineLine1: updates.headlineLine1,
        }),
        ...(updates.headlineLine2 !== undefined && {
          headlineLine2: updates.headlineLine2,
        }),
        ...(updates.description !== undefined && {
          description: updates.description,
        }),
        ...(updates.offerPillText !== undefined && {
          offerPillText: updates.offerPillText,
        }),
        ...(updates.primaryCtaLabel !== undefined && {
          primaryCtaLabel: updates.primaryCtaLabel,
        }),
        ...(updates.primaryCtaHref !== undefined && {
          primaryCtaHref: updates.primaryCtaHref,
        }),
        ...(updates.secondaryCtaLabel !== undefined && {
          secondaryCtaLabel: updates.secondaryCtaLabel,
        }),
        ...(updates.secondaryCtaHref !== undefined && {
          secondaryCtaHref: updates.secondaryCtaHref,
        }),
        ...(updates.imageUrl !== undefined && { imageUrl: updates.imageUrl }),
        ...(updates.posterTheme !== undefined && {
          posterTheme: updates.posterTheme,
        }),
        ...(updates.overlayOpacity !== undefined && {
          overlayOpacity: Math.min(
            90,
            Math.max(25, Math.round(Number(updates.overlayOpacity)))
          ),
        }),
        ...(updates.textAlignment !== undefined && {
          textAlignment:
            updates.textAlignment === "center" ? "center" : "left",
        }),
        ...(updates.showServiceCards !== undefined && {
          showServiceCards: updates.showServiceCards,
        }),
      },
    });

    return NextResponse.json({ ok: true, poster: updated });
  } catch (error) {
    console.error("Poster update error:", error);
    return NextResponse.json(
      { ok: false, error: "Could not update poster." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const prisma = getPrisma();

    const count = await prisma.heroPoster.count();
    if (count <= 1) {
      return NextResponse.json(
        { ok: false, error: "At least one hero poster must remain active." },
        { status: 400 }
      );
    }

    await prisma.heroPoster.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Poster delete error:", error);
    return NextResponse.json(
      { ok: false, error: "Could not delete poster." },
      { status: 500 }
    );
  }
}
