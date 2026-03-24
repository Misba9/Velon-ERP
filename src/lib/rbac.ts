import type { UserRole } from "@/types/roles";
import { PATHS } from "@/lib/paths";

export type NavItem = {
  title: string;
  href: string;
  icon: string;
  roles: UserRole[];
  exact?: boolean;
};

export const NAV_ITEMS: NavItem[] = [
  {
    title: "Overview",
    href: PATHS.admin.dashboard,
    icon: "LayoutDashboard",
    roles: ["admin"],
    exact: true,
  },
  {
    title: "Businesses",
    href: PATHS.admin.businesses,
    icon: "Building2",
    roles: ["admin"],
  },
  {
    title: "Subscriptions",
    href: PATHS.admin.subscriptions,
    icon: "CreditCard",
    roles: ["admin"],
  },
  {
    title: "Analytics",
    href: PATHS.admin.analytics,
    icon: "BarChart3",
    roles: ["admin"],
  },
  {
    title: "Overview",
    href: PATHS.business.dashboard,
    icon: "LayoutDashboard",
    roles: ["business_owner", "staff"],
    exact: true,
  },
  {
    title: "Customers",
    href: PATHS.business.customers,
    icon: "Users",
    roles: ["business_owner", "staff"],
  },
  {
    title: "Inventory",
    href: PATHS.business.inventory,
    icon: "Package",
    roles: ["business_owner", "staff"],
  },
  {
    title: "POS",
    href: PATHS.business.pos,
    icon: "ScanLine",
    roles: ["business_owner", "staff"],
  },
  {
    title: "Reports",
    href: PATHS.business.reports,
    icon: "TrendingUp",
    roles: ["business_owner", "staff"],
  },
  {
    title: "Billing",
    href: PATHS.business.billing,
    icon: "CreditCard",
    roles: ["business_owner", "staff"],
  },
  {
    title: "Partners",
    href: PATHS.business.partners,
    icon: "Handshake",
    roles: ["business_owner"],
  },
  {
    title: "Overview",
    href: PATHS.sales.dashboard,
    icon: "LayoutDashboard",
    roles: ["sales_partner"],
    exact: true,
  },
  {
    title: "Leads",
    href: PATHS.sales.leads,
    icon: "UserPlus",
    roles: ["sales_partner"],
  },
  {
    title: "Earnings",
    href: PATHS.sales.earnings,
    icon: "Wallet",
    roles: ["sales_partner"],
  },
];

export function navItemsForRole(role: UserRole): NavItem[] {
  return NAV_ITEMS.filter((item) => item.roles.includes(role));
}
