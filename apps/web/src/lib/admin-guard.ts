import { NextResponse } from "next/server";
import { AdminSession, getAdminSession } from "@/lib/auth-session";

export async function requireAdminSession(): Promise<
  | { ok: true; session: AdminSession }
  | { ok: false; response: NextResponse }
> {
  const session = await getAdminSession();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: "Admin authentication required." },
        { status: 401 }
      ),
    };
  }
  return { ok: true, session };
}
