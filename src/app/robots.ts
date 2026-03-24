import { SITE_URL } from "@/lib/marketing/site-config";
import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/dashboard/",
        "/inventory/",
        "/billing/",
        "/pos/",
        "/customers/",
        "/reports/",
        "/partners/",
        "/admin/",
        "/businesses/",
        "/subscriptions/",
        "/analytics/",
        "/partner/",
        "/leads/",
        "/earnings/",
        "/settings/",
        "/api/",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
