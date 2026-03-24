import { parseAdminSessionFromCookieStore } from "@/lib/auth/admin-session";
import { cookies } from "next/headers";

export async function getAdminSessionFromServerCookies() {
  const cookieStore = await cookies();
  return parseAdminSessionFromCookieStore((name) =>
    cookieStore.get(name)?.value
  );
}
