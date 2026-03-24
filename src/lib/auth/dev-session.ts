import { DEV_MOCK_SESSION_COOKIE } from "@/lib/auth/constants";
import { verifySessionPayload } from "@/lib/auth/signed-session";
import type { UserRole } from "@/types/roles";
import type { NextRequest } from "next/server";

export type DevMockPayload = {
  kind: "dev";
  role: UserRole;
  email: string;
  exp: number;
};

export function getDevMockSecretOrEmpty(): string {
  const explicit = process.env.DEV_MOCK_SESSION_SECRET?.trim();
  if (explicit) return explicit;
  return process.env.NODE_ENV === "development"
    ? "velon-dev-mock-secret-change-in-production"
    : "";
}

export async function parseDevMockSession(
  request: NextRequest
): Promise<DevMockPayload | null> {
  if (process.env.NODE_ENV !== "development") return null;
  const secret = getDevMockSecretOrEmpty();
  if (!secret) return null;
  const raw = request.cookies.get(DEV_MOCK_SESSION_COOKIE)?.value;
  if (!raw) return null;
  const data = await verifySessionPayload(raw, secret);
  if (!data || data.kind !== "dev") return null;
  if (typeof data.email !== "string") return null;
  if (typeof data.role !== "string") return null;
  const role = data.role as UserRole;
  return {
    kind: "dev",
    role,
    email: data.email,
    exp: typeof data.exp === "number" ? data.exp : 0,
  };
}
