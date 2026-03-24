/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [
      { source: "/login", destination: "/business/login", permanent: true },
      { source: "/signup", destination: "/business/signup", permanent: true },
      { source: "/dashboard", destination: "/business/dashboard", permanent: true },
      { source: "/inventory", destination: "/business/inventory", permanent: true },
      { source: "/billing", destination: "/business/billing", permanent: true },
      { source: "/pos", destination: "/business/pos", permanent: true },
      { source: "/customers", destination: "/business/customers", permanent: true },
      { source: "/reports", destination: "/business/reports", permanent: true },
      { source: "/settings", destination: "/business/settings", permanent: true },
      { source: "/partners", destination: "/business/partners", permanent: true },
      { source: "/forgot-password", destination: "/business/forgot-password", permanent: true },
      { source: "/admin-login", destination: "/admin/login", permanent: true },
      { source: "/admin", destination: "/admin/dashboard", permanent: true },
      { source: "/businesses", destination: "/admin/businesses", permanent: true },
      { source: "/subscriptions", destination: "/admin/subscriptions", permanent: true },
      { source: "/analytics", destination: "/admin/analytics", permanent: true },
      { source: "/partner-login", destination: "/sales/login", permanent: true },
      { source: "/partner", destination: "/sales/dashboard", permanent: true },
      { source: "/leads", destination: "/sales/leads", permanent: true },
      { source: "/earnings", destination: "/sales/earnings", permanent: true },
      { source: "/upgrade", destination: "/business/subscription", permanent: true },
    ];
  },
};

export default nextConfig;
