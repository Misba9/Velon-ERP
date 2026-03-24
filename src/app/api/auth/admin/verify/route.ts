import { verifySessionPayload } from "@/lib/auth/signed-session";
import { getAdminSessionSecretOrEmpty } from "@/lib/auth/admin-session";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = request.headers.get("authorization");
  const token = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
  if (!token) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const secret = getAdminSessionSecretOrEmpty();
  if (!secret) {
    return NextResponse.json({ ok: false }, { status: 503 });
  }
  const data = await verifySessionPayload(token, secret);
  if (!data || data.kind !== "admin" || typeof data.email !== "string") {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  return NextResponse.json({ ok: true, email: data.email });
}
