import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/brand";

/**
 * /robots.txt. Crawlers get the public pages; the signed-in app only
 * redirects them to /login, so they're kept out to save the crawl.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/auth/",
        "/admin",
        "/admin-mfa",
        "/setup",
        "/session/",
        "/report/",
        "/profile",
        "/settings",
        "/friends",
        "/reset-password",
        "/finish-signup",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
