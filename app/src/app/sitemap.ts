import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { getCategories, getProducts } from "@/features/catalog/services/catalogService";

// Rebuild hourly so newly published products are listed without a redeploy.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = siteConfig.url.replace(/\/$/, "");
  const [products, categories] = await Promise.all([getProducts(), getCategories()]);

  const staticEntries: MetadataRoute.Sitemap = ["", "/products", "/about", "/contact"].map((path) => ({
    url: `${baseUrl}${path}`,
    changeFrequency: "monthly",
  }));

  const categoryEntries: MetadataRoute.Sitemap = categories.map((category) => ({
    url: `${baseUrl}/categories/${category.slug}`,
    changeFrequency: "monthly",
  }));

  const productEntries: MetadataRoute.Sitemap = products.map((product) => ({
    url: `${baseUrl}/products/${product.slug}`,
    changeFrequency: "monthly",
  }));

  return [...staticEntries, ...categoryEntries, ...productEntries];
}
