import { DEV_MOCK_SESSION_COOKIE } from "@/lib/auth/constants";
import { getDevMockSecretOrEmpty, type DevMockPayload } from "@/lib/auth/dev-session";
import { verifySessionPayload } from "@/lib/auth/signed-session";
import { cookies } from "next/headers";

export async function getDevMockFromServerCookies(): Promise<DevMockPayload | null> {
  if (process.env.NODE_ENV !== "development") return null;
  const secret = getDevMockSecretOrEmpty();
  if (!secret) return null;
  const cookieStore = await cookies();
  const raw = cookieStore.get(DEV_MOCK_SESSION_COOKIE)?.value;
  if (!raw) return null;
  const data = await verifySessionPayload(raw, secret);
  if (!data || data.kind !== "dev") return null;
  if (typeof data.email !== "string") return null;
  if (typeof data.role !== "string") return null;
  return {
    kind: "dev",
    role: data.role as DevMockPayload["role"],
    email: data.email,
    exp: typeof data.exp === "number" ? data.exp : 0,
  };
}
