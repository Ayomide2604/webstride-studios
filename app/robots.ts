import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/v1", "/v1/", "/api/"] }],
    sitemap: "https://www.webstridestudios.ca/sitemap.xml",
    host: "https://www.webstridestudios.ca",
  };
}
