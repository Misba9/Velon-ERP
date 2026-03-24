import { ADMIN_SESSION_COOKIE } from "@/lib/auth/constants";
import { verifySessionPayload } from "@/lib/auth/signed-session";
import type { NextRequest } from "next/server";

export type AdminSessionPayload = {
  kind: "admin";
  email: string;
  exp: number;
};

function getAdminSessionSecret(): string {
  const explicit = process.env.ADMIN_SESSION_SECRET?.trim();
  if (explicit) return explicit;
  const email = process.env.ADMIN_EMAIL?.trim() ?? "";
  const pass = process.env.ADMIN_PASSWORD?.trim() ?? "";
  if (!email && !pass) return "";
  return `velon-admin:${email}:${pass.length}`;
}

export function getAdminSessionSecretOrEmpty(): string {
  return getAdminSessionSecret();
}

async function parseAdminToken(
  raw: string | null | undefined
): Promise<AdminSessionPayload | null> {
  const secret = getAdminSessionSecret();
  if (!secret || !raw) return null;
  const data = await verifySessionPayload(raw, secret);
  if (!data || data.kind !== "admin") return null;
  if (typeof data.email !== "string") return null;
  return {
    kind: "admin",
    email: data.email,
    exp: typeof data.exp === "number" ? data.exp : 0,
  };
}

export async function parseAdminSessionCookie(
  request: NextRequest
): Promise<AdminSessionPayload | null> {
  return parseAdminToken(request.cookies.get(ADMIN_SESSION_COOKIE)?.value);
}

export async function parseAdminSessionFromCookieStore(
  getCookie: (name: string) => string | undefined
): Promise<AdminSessionPayload | null> {
  return parseAdminToken(getCookie(ADMIN_SESSION_COOKIE));
}
