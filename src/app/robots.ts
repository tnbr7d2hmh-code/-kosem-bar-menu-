import type { MetadataRoute } from "next";

const appUrl = process.env.APP_URL ?? process.env.RENDER_EXTERNAL_URL ?? "http://localhost:3000";

export default function robots(): MetadataRoute.Robots {
  const hiddenAdminPath = process.env.ADMIN_ROUTE_KEY ? `/${process.env.ADMIN_ROUTE_KEY}` : "/admin";
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin/", hiddenAdminPath] }, sitemap: `${appUrl}/sitemap.xml` };
}
