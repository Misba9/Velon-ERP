import { publicEnv } from "@/config/env";
import { ROLE_ROUTES } from "@/lib/config/routes";
import { PATHS } from "@/lib/paths";
import { ensureProfileForAuthUser } from "@/lib/supabase/profile";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (code) {
    const cookieStore = cookies();
    const supabase = createServerClient(
      publicEnv.supabase.url,
      publicEnv.supabase.anonKey,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(
            cookiesToSet: {
              name: string;
              value: string;
              options: CookieOptions;
            }[]
          ) {
            try {
              cookiesToSet.forEach(({ name, value, options }) =>
                cookieStore.set(name, value, options)
              );
            } catch {
              /* read-only cookie context */
            }
          },
        },
      }
    );
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const profile = await ensureProfileForAuthUser(supabase, user, {
          role: "business_owner",
        });

        if (!profile || !profile.role) {
          return NextResponse.redirect(`${origin}/sales/login?error=no-profile`);
        }

        if (profile.role === "sales_partner") {
          return NextResponse.redirect(`${origin}${ROLE_ROUTES.sales_partner}`);
        }

        if (profile.role === "business_owner" || profile.role === "staff") {
          return NextResponse.redirect(`${origin}${ROLE_ROUTES.business_owner}`);
        }

        if (profile.role === "admin") {
          return NextResponse.redirect(`${origin}${ROLE_ROUTES.admin}`);
        }

        return NextResponse.redirect(
          `${origin}${PATHS.business.login}?error=invalid-role`
        );
      }
    }
  }

  return NextResponse.redirect(`${origin}/sales/login?error=auth`);
}
