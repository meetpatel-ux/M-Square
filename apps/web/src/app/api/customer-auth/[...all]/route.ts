import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/better-auth";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { GET: handler } = toNextJsHandler(getAuth());
  return handler(req);
}

export async function POST(req: Request) {
  const { POST: handler } = toNextJsHandler(getAuth());
  return handler(req);
}
