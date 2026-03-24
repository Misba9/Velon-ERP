export const USER_ROLES = [
  "business_owner",
  "staff",
  "sales_partner",
  "admin",
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const ROLE_LABELS: Record<UserRole, string> = {
  business_owner: "Business Owner",
  staff: "Staff",
  sales_partner: "Sales Partner",
  admin: "Platform Admin",
};

export function parseUserRole(value: unknown): UserRole {
  if (value === "super_admin") return "staff";
  if (value === "admin") return "staff";
  if (typeof value === "string" && USER_ROLES.includes(value as UserRole)) {
    return value as UserRole;
  }
  return "staff";
}

/** Roles users may pick at signup; assign `business_owner` in Supabase Studio. */
export const SIGNUP_SELECTABLE_ROLES = ["staff", "sales_partner"] as const satisfies readonly UserRole[];
