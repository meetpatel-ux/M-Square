import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/admin-guard";
import { getPrisma } from "@/lib/prisma";
import { HeroPoster } from "@/lib/types";

export async function POST(req: Request) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json()) as Partial<HeroPoster> & { id?: string };
    const prisma = getPrisma();

    const maxOrder = await prisma.heroPoster.aggregate({
      _max: { sortOrder: true },
    });

    const created = await prisma.heroPoster.create({
      data: {
        id: body.id?.trim() || `poster-${Date.now().toString(36)}`,
        isActive: body.isActive ?? true,
        sortOrder: (maxOrder._max.sortOrder ?? -1) + 1,
        badge: body.badge ?? "DAILY OFFER",
        headlineLine1: body.headlineLine1 ?? "New Arrival.",
        headlineLine2: body.headlineLine2 ?? "Today Only.",
        description:
          body.description ?? "Chikhli Pickup ₹0 · Navsari & Valsad 24–48h.",
        offerPillText: body.offerPillText ?? "20% OFF",
        primaryCtaLabel: body.primaryCtaLabel ?? "Shop Now",
        primaryCtaHref: body.primaryCtaHref ?? "#catalog",
        secondaryCtaLabel: body.secondaryCtaLabel ?? "Men",
        secondaryCtaHref: body.secondaryCtaHref ?? "/shop/men",
        imageUrl: body.imageUrl ?? "/images/hoodie.jpg",
        posterTheme: body.posterTheme ?? "crimson-noir",
        overlayOpacity: Math.min(
          90,
          Math.max(25, Math.round(Number(body.overlayOpacity ?? 62)))
        ),
        textAlignment: body.textAlignment === "center" ? "center" : "left",
        showServiceCards: body.showServiceCards ?? true,
      },
    });

    return NextResponse.json({ ok: true, poster: created });
  } catch (error) {
    console.error("Create poster error:", error);
    return NextResponse.json(
      { ok: false, error: "Could not create poster." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json()) as
      | {
          action: "SLIDER_CONFIG";
          autoPlay?: boolean;
          intervalSeconds?: number;
          transitionStyle?: "smooth-fade" | "silk-slide";
        }
      | {
          action: "REORDER";
          posterId: string;
          direction: "up" | "down";
        };

    const prisma = getPrisma();

    if (body.action === "SLIDER_CONFIG") {
      const current = await prisma.storeConfig.findUnique({
        where: { id: "default" },
      });

      const updated = await prisma.storeConfig.upsert({
        where: { id: "default" },
        update: {
          sliderAutoPlay: body.autoPlay ?? current?.sliderAutoPlay ?? true,
          sliderIntervalSeconds:
            body.intervalSeconds ?? current?.sliderIntervalSeconds ?? 6,
          sliderTransitionStyle:
            body.transitionStyle ??
            current?.sliderTransitionStyle ??
            "silk-slide",
        },
        create: {
          id: "default",
          sliderAutoPlay: body.autoPlay ?? true,
          sliderIntervalSeconds: body.intervalSeconds ?? 6,
          sliderTransitionStyle: body.transitionStyle ?? "silk-slide",
        },
      });

      return NextResponse.json({ ok: true, config: updated });
    }

    if (body.action === "REORDER") {
      const list = await prisma.heroPoster.findMany({
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      });
      const idx = list.findIndex((p) => p.id === body.posterId);
      if (idx === -1) {
        return NextResponse.json(
          { ok: false, error: "Poster not found." },
          { status: 404 }
        );
      }
      const swapIdx = body.direction === "up" ? idx - 1 : idx + 1;
      if (swapIdx >= 0 && swapIdx < list.length) {
        [list[idx], list[swapIdx]] = [list[swapIdx], list[idx]];
        await prisma.$transaction(
          list.map((poster, i) =>
            prisma.heroPoster.update({
              where: { id: poster.id },
              data: { sortOrder: i },
            })
          )
        );
      }
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json(
      { ok: false, error: "Unsupported poster action." },
      { status: 400 }
    );
  } catch (error) {
    console.error("Poster batch update error:", error);
    return NextResponse.json(
      { ok: false, error: "Could not update poster settings." },
      { status: 500 }
    );
  }
}
