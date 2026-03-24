import { ADMIN_SESSION_COOKIE, DEV_MOCK_SESSION_COOKIE } from "@/lib/auth/constants";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Clears admin + dev mock HTTP-only cookies (call after Supabase signOut). */
export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  res.cookies.set(DEV_MOCK_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
