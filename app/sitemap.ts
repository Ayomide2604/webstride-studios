import type { MetadataRoute } from "next";
import { posts } from "./lib/posts";

const SITE_URL = "https://www.webstridestudios.ca";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = ["", "/services", "/pricing", "/work", "/about", "/blog", "/contact"].map((path) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: "monthly" as const,
    priority: path === "" ? 1 : 0.8,
  }));
  const blogRoutes = posts.map((post) => ({
    url: `${SITE_URL}/blog/${post.slug}`,
    lastModified: post.date,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));
  return [...staticRoutes, ...blogRoutes];
}
