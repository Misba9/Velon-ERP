/** Canonical routes — marketing (pages/) vs panels (app/). */
export const PATHS = {
  marketing: {
    home: "/",
    about: "/about",
    features: "/features",
    pricing: "/pricing",
    contact: "/contact",
    demo: "/demo",
  },
  business: {
    login: "/business/login",
    signup: "/business/signup",
    forgotPassword: "/business/forgot-password",
    dashboard: "/business/dashboard",
    inventory: "/business/inventory",
    billing: "/business/billing",
    pos: "/business/pos",
    customers: "/business/customers",
    reports: "/business/reports",
    partners: "/business/partners",
    subscription: "/business/subscription",
    settings: "/business/settings",
  },
  admin: {
    login: "/admin/login",
    dashboard: "/admin/dashboard",
    businesses: "/admin/businesses",
    subscriptions: "/admin/subscriptions",
    analytics: "/admin/analytics",
    settings: "/admin/settings",
  },
  sales: {
    login: "/sales/login",
    signup: "/sales/signup",
    dashboard: "/sales/dashboard",
    leads: "/sales/leads",
    earnings: "/sales/earnings",
    settings: "/sales/settings",
  },
} as const;

export const MARKETING_LOGIN_LINKS = [
  { href: PATHS.business.login, label: "Business" },
  { href: PATHS.admin.login, label: "Admin" },
  { href: PATHS.sales.login, label: "Sales" },
] as const;
