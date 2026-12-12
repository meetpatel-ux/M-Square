import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/admin-guard";
import { getPrisma } from "@/lib/prisma";
import { ExchangeRequest } from "@/lib/types";

const VALID_EXCHANGE_STATUSES = new Set<ExchangeRequest["status"]>([
  "REQUESTED",
  "APPROVED",
  "IN_TRANSIT",
  "COMPLETED",
]);

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const body = (await req.json()) as { status?: ExchangeRequest["status"] };
    if (!body.status || !VALID_EXCHANGE_STATUSES.has(body.status)) {
      return NextResponse.json(
        { ok: false, error: "Invalid exchange status." },
        { status: 400 }
      );
    }

    const prisma = getPrisma();
    const updated = await prisma.exchangeRequest.update({
      where: { id },
      data: { status: body.status },
    });

    return NextResponse.json({ ok: true, exchange: updated });
  } catch (error) {
    console.error("Exchange status update error:", error);
    return NextResponse.json(
      { ok: false, error: "Could not update exchange status." },
      { status: 500 }
    );
  }
}
