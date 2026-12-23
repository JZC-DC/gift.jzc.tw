import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/shareholder-gift-cards", "/blog", "/privacy", "/llms.txt"],
        // 需要登入的 App 頁面不收錄
        disallow: ["/dashboard", "/scan", "/settings", "/api/"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
