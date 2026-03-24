import { PATHS } from "@/lib/paths";

export const ROLE_ROUTES = {
  business_owner: PATHS.business.dashboard,
  sales_partner: PATHS.sales.dashboard,
  admin: PATHS.admin.dashboard,
} as const;

