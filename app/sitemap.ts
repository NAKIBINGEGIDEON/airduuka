import type { MetadataRoute } from "next";
import { config } from "@/lib/config";
import { list } from "@/lib/db";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await list("products");
  return [
    { url: config.siteUrl, changeFrequency: "daily", priority: 1 },
    { url: `${config.siteUrl}/products`, changeFrequency: "daily" },
    { url: `${config.siteUrl}/community` },
    ...products.map((p) => ({ url: `${config.siteUrl}/products/${p.slug}`, lastModified: p.updatedAt })),
  ];
}
