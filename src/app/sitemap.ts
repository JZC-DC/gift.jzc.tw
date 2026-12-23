import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { BLOG_PATH, POSTS } from "@/lib/blog";

export default function sitemap(): MetadataRoute.Sitemap {
  const updated = new Date("2026-12-01");
  return [
    { url: SITE_URL, lastModified: updated, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}${BLOG_PATH}`, lastModified: new Date(POSTS[0].updated), changeFrequency: "weekly", priority: 0.8 },
    ...POSTS.map((p) => ({
      url: `${SITE_URL}${p.path}`,
      lastModified: new Date(p.updated),
      changeFrequency: "monthly" as const,
      priority: 0.9,
    })),
    { url: `${SITE_URL}/privacy`, lastModified: new Date("2026-11-29"), changeFrequency: "yearly", priority: 0.3 },
  ];
}
