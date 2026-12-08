import { categories } from "../data/categories";
import { products } from "../data/products";
import type { Category, Product, ProductQuery } from "../types";

/**
 * Data access layer for the catalog.
 *
 * Every function is async and returns plain typed objects, so swapping the
 * in-memory data for Prisma/PostgreSQL later only changes this file;
 * pages and components stay untouched.
 */

function matchesSearch(product: Product, search: string): boolean {
  const haystack = [
    product.name,
    product.id,
    product.fabricType,
    product.description,
    product.category,
    ...product.availableColors.map((color) => color.name),
  ]
    .join(" ")
    .toLowerCase();

  return search
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word));
}

export async function getProducts(query: ProductQuery = {}): Promise<Product[]> {
  const { search, category, gender, featured, limit } = query;

  const results = products.filter((product) => {
    if (category && product.category !== category) return false;
    if (gender && product.gender !== gender && product.gender !== "unisex") return false;
    if (featured !== undefined && product.featured !== featured) return false;
    if (search && !matchesSearch(product, search)) return false;
    return true;
  });

  return limit ? results.slice(0, limit) : results;
}

export async function getFeaturedProducts(limit?: number): Promise<Product[]> {
  return getProducts({ featured: true, limit });
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  return products.find((product) => product.slug === slug) ?? null;
}

/** Same-category products first, then same-gender products. */
export async function getRelatedProducts(product: Product, limit = 4): Promise<Product[]> {
  const others = products.filter((candidate) => candidate.id !== product.id);
  const sameCategory = others.filter((candidate) => candidate.category === product.category);
  const sameGender = others.filter(
    (candidate) => candidate.category !== product.category && candidate.gender === product.gender,
  );

  return [...sameCategory, ...sameGender].slice(0, limit);
}

export async function getCategories(): Promise<Category[]> {
  return categories;
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  return categories.find((category) => category.slug === slug) ?? null;
}
