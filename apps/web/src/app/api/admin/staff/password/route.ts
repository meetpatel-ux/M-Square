import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/admin-guard";
import {
  hashStaffPassword,
  verifyAdminCredentials,
} from "@/lib/auth-session";
import { getPrisma } from "@/lib/prisma";

export async function PATCH(req: Request) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json()) as {
      currentPasscode?: string;
      newPasscode?: string;
    };

    const currentPasscode = body.currentPasscode?.trim() ?? "";
    const newPasscode = body.newPasscode?.trim() ?? "";

    if (newPasscode.length < 8) {
      return NextResponse.json(
        { ok: false, error: "New passcode must be at least 8 characters." },
        { status: 400 }
      );
    }

    const verified = await verifyAdminCredentials(
      auth.session.identifier,
      currentPasscode
    );
    if (!verified) {
      return NextResponse.json(
        { ok: false, error: "Current passcode is incorrect." },
        { status: 401 }
      );
    }

    const passwordHash = hashStaffPassword(newPasscode);
    const prisma = getPrisma();

    const staff = await prisma.staffAccount.findFirst({
      where: {
        OR: [
          { identifier: auth.session.identifier },
          { phone: auth.session.identifier },
        ],
      },
    });

    if (staff) {
      await prisma.staffAccount.update({
        where: { id: staff.id },
        data: { passwordHash },
      });
    } else {
      const normalized = auth.session.identifier;
      const phone = /^\d{10}$/.test(normalized)
        ? normalized
        : `000${Date.now().toString().slice(-7)}`;
      await prisma.staffAccount.create({
        data: {
          identifier: normalized,
          phone,
          name: auth.session.staffName,
          role: "ADMIN",
          passwordHash,
          isActive: true,
        },
      });
    }

    return NextResponse.json({
      ok: true,
      message: `Passcode updated securely in PostgreSQL for ${auth.session.staffName}.`,
    });
  } catch (error) {
    console.error("Staff password update error:", error);
    return NextResponse.json(
      { ok: false, error: "Could not update passcode." },
      { status: 500 }
    );
  }
}
