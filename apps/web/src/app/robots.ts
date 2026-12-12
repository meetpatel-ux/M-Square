import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL || "https://m-square-gilt.vercel.app";

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/shop/", "/product/", "/contact", "/login", "/orders"],
        disallow: ["/admin", "/admin/", "/api/", "/checkout"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
