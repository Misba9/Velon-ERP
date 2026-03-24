import {
  DEV_MOCK_SESSION_COOKIE,
  SESSION_COOKIE_BASE,
  SESSION_COOKIE_MAX_AGE,
} from "@/lib/auth/constants";
import { getDevMockSecretOrEmpty } from "@/lib/auth/dev-session";
import { signSessionPayload } from "@/lib/auth/signed-session";
import type { UserRole } from "@/types/roles";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const MOCK_USERS: Record<
  string,
  { password: string; role: UserRole }
> = {
  "owner@test.com": { password: "123456", role: "business_owner" },
  "partner@test.com": { password: "123456", role: "sales_partner" },
};

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let out = 0;
  for (let i = 0; i < a.length; i++) {
    out |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return out === 0;
}

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const secret = getDevMockSecretOrEmpty();
  if (!secret) {
    return NextResponse.json({ error: "Dev mock is not available." }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const email =
    body && typeof body === "object" && "email" in body
      ? String((body as { email: unknown }).email ?? "").trim().toLowerCase()
      : "";
  const password =
    body && typeof body === "object" && "password" in body
      ? String((body as { password: unknown }).password ?? "")
      : "";

  const mock = MOCK_USERS[email];
  if (!mock || !timingSafeEqual(password, mock.password)) {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  }

  const exp = Date.now() + SESSION_COOKIE_MAX_AGE * 1000;
  const token = await signSessionPayload(
    { kind: "dev", email, role: mock.role, exp },
    secret
  );

  const res = NextResponse.json({ ok: true, role: mock.role });
  res.cookies.set(DEV_MOCK_SESSION_COOKIE, token, {
    ...SESSION_COOKIE_BASE,
    maxAge: SESSION_COOKIE_MAX_AGE,
  });
  return res;
}
