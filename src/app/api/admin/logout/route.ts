import { NextRequest, NextResponse } from "next/server";
import { clearSessionCookie, requireAdminApi } from "@/lib/auth";

export async function POST(request: NextRequest) {
  const auth = await requireAdminApi(request, { checkCsrf: true });
  if (!auth.ok) return auth.response;

  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
