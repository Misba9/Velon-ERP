import { SESSION_COOKIE_MAX_AGE } from "@/lib/auth/constants";
import { signSessionPayload } from "@/lib/auth/signed-session";
import { getAdminCredentials } from "@/config/env.server";
import { getAdminSessionSecretOrEmpty } from "@/lib/auth/admin-session";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let out = 0;
  for (let i = 0; i < a.length; i++) {
    out |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return out === 0;
}

export async function POST(request: Request) {
  const creds = getAdminCredentials();
  const secret = getAdminSessionSecretOrEmpty();
  if (!creds || !secret) {
    return NextResponse.json(
      { error: "Admin login is not configured." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const email =
    body && typeof body === "object" && "email" in body
      ? String((body as { email: unknown }).email ?? "")
      : "";
  const password =
    body && typeof body === "object" && "password" in body
      ? String((body as { password: unknown }).password ?? "")
      : "";

  if (
    !timingSafeEqual(email, creds.email) ||
    !timingSafeEqual(password, creds.password)
  ) {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  }

  const exp = Date.now() + SESSION_COOKIE_MAX_AGE * 1000;
  const token = await signSessionPayload(
    { kind: "admin", email: creds.email, exp },
    secret
  );

  return NextResponse.json({ ok: true, token })
}
