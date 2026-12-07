import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: process.env.APP_URL ?? process.env.RENDER_EXTERNAL_URL ?? "http://localhost:3000", changeFrequency: "daily", priority: 1 }];
}
