import { SITE_URL } from "@/lib/marketing/site-config";
import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = SITE_URL;
  const paths = [
    "",
    "/about",
    "/features",
    "/pricing",
    "/contact",
    "/demo",
  ];
  const now = new Date();

  return paths.map((path) => ({
    url: `${base}${path || "/"}`,
    lastModified: now,
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority:
      path === ""
        ? 1
        : path === "/pricing" || path === "/features"
          ? 0.9
          : 0.7,
  }));
}
