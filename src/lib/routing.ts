import { ROLE_ROUTES } from "@/lib/config/routes";
import { PATHS } from "@/lib/paths";
import type { UserRole } from "@/types/roles";

export function pathMatches(prefix: string, pathname: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function getHomePathForRole(role: UserRole): string {
  switch (role) {
    case "admin":
      return ROLE_ROUTES.admin;
    case "business_owner":
    case "staff":
      return ROLE_ROUTES.business_owner;
    case "sales_partner":
      return ROLE_ROUTES.sales_partner;
  }
}

export function isPathAllowedForRole(role: UserRole, pathname: string): boolean {
  if (pathMatches(PATHS.business.settings, pathname)) return true;
  if (pathMatches(PATHS.sales.settings, pathname)) return true;
  if (pathMatches(PATHS.admin.settings, pathname)) return true;

  if (role === "admin") {
    return (
      pathMatches("/admin", pathname) &&
      pathname !== PATHS.admin.login &&
      !pathname.startsWith("/admin/login/")
    );
  }

  if (role === "business_owner" || role === "staff") {
    return (
      pathMatches("/business", pathname) &&
      pathname !== PATHS.business.login &&
      !pathname.startsWith("/business/login/") &&
      pathname !== PATHS.business.signup &&
      !pathname.startsWith("/business/signup/") &&
      pathname !== PATHS.business.forgotPassword
    );
  }

  if (role === "sales_partner") {
    return (
      pathMatches("/sales", pathname) &&
      pathname !== PATHS.sales.login &&
      !pathname.startsWith("/sales/login/") &&
      pathname !== PATHS.sales.signup &&
      !pathname.startsWith("/sales/signup/")
    );
  }

  return false;
}

export function safeNextPathForRole(
  _next: string | null,
  role: UserRole | null
): string {
  if (role === "admin") return ROLE_ROUTES.admin;
  if (role === "business_owner" || role === "staff") {
    return ROLE_ROUTES.business_owner;
  }
  if (role === "sales_partner") return ROLE_ROUTES.sales_partner;
  return PATHS.business.login;
}
