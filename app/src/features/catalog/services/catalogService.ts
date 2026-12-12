import { createClient } from "@/lib/supabase/server";
import { createPublicClient } from "@/lib/supabase/public";
import { isSupabaseConfigured } from "@/lib/env";
import { logger } from "@/lib/logger";
import { resolveImageUrl } from "@/lib/storage";
import type {
  Category,
  Gender,
  Product,
  ProductQuery,
  ProductSpecification,
  WholesaleTerms,
} from "../types";

/**
 * Data access layer for the catalogue, backed by Supabase (PostgreSQL).
 *
 * Reads use an anonymous client, so they only ever return what an anonymous
 * visitor may see under RLS: PUBLISHED products. Pages and components only
 * receive the plain typed objects defined in ../types.
 */

interface ProductRow {
  id: string;
  sku: string | null;
  name: string;
  slug: string;
  description: string;
  gender: Gender;
  fabric_type: string;
  specifications: ProductSpecification[] | null;
  retail_price: number | string | null;
  featured: boolean;
  categories: { slug: string } | { slug: string }[] | null;
  product_variants:
    | { id: string; color_name: string; color_hex: string; stock_suits: number; sort_order: number }[]
    | null;
  product_images: { path: string; alt: string; sort_order: number }[] | null;
}

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string;
  image_path: string | null;
}

const PRODUCT_SELECT =
  "id, sku, name, slug, description, gender, fabric_type, specifications, retail_price, featured, " +
  "categories(slug), " +
  "product_variants(id, color_name, color_hex, stock_suits, sort_order), " +
  "product_images(path, alt, sort_order)";

function toProduct(row: ProductRow): Product {
  const variants = [...(row.product_variants ?? [])]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((variant) => ({
      id: variant.id,
      colorName: variant.color_name,
      hex: variant.color_hex,
      stock: variant.stock_suits,
    }));

  const images = [...(row.product_images ?? [])]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((image) => ({ src: resolveImageUrl(image.path), alt: image.alt || row.name }));

  const category = Array.isArray(row.categories) ? row.categories[0] : row.categories;

  return {
    id: row.id,
    sku: row.sku ?? row.id.slice(0, 8).toUpperCase(),
    name: row.name,
    slug: row.slug,
    description: row.description,
    category: category?.slug ?? "",
    gender: row.gender,
    fabricType: row.fabric_type,
    availableColors: variants.map((variant) => ({ name: variant.colorName, hex: variant.hex })),
    variants,
    images,
    featured: row.featured,
    specifications: row.specifications ?? [],
    price: row.retail_price === null ? undefined : Number(row.retail_price),
    totalStock: variants.reduce((sum, variant) => sum + variant.stock, 0),
  };
}

function matchesSearch(product: Product, search: string): boolean {
  const haystack = [
    product.name,
    product.sku,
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

async function fetchPublishedProducts(): Promise<Product[]> {
  if (!isSupabaseConfigured()) return [];

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("status", "published")
    .order("featured", { ascending: false })
    .order("name");

  if (error) {
    logger.error(`catalog: failed to load products: ${error.message}`);
    return [];
  }

  return ((data ?? []) as unknown as ProductRow[]).map(toProduct);
}

export async function getProducts(query: ProductQuery = {}): Promise<Product[]> {
  const { search, category, gender, featured, limit } = query;
  const all = await fetchPublishedProducts();

  const results = all.filter((product) => {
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
  if (!isSupabaseConfigured()) return null;

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (error) {
    logger.error(`catalog: failed to load product ${slug}: ${error.message}`);
    return null;
  }

  return data ? toProduct(data as unknown as ProductRow) : null;
}

/** Same-category products first, then same-gender products. */
export async function getRelatedProducts(product: Product, limit = 4): Promise<Product[]> {
  const others = (await fetchPublishedProducts()).filter((candidate) => candidate.id !== product.id);
  const sameCategory = others.filter((candidate) => candidate.category === product.category);
  const sameGender = others.filter(
    (candidate) => candidate.category !== product.category && candidate.gender === product.gender,
  );

  return [...sameCategory, ...sameGender].slice(0, limit);
}

function toCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    image: row.image_path ? resolveImageUrl(row.image_path) : "/images/categories/cotton.svg",
  };
}

export async function getCategories(): Promise<Category[]> {
  if (!isSupabaseConfigured()) return [];

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, slug, description, image_path")
    .order("sort_order")
    .order("name");

  if (error) {
    logger.error(`catalog: failed to load categories: ${error.message}`);
    return [];
  }

  return ((data ?? []) as CategoryRow[]).map(toCategory);
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  const categories = await getCategories();
  return categories.find((category) => category.slug === slug) ?? null;
}

/**
 * Wholesale terms for one product, read AS THE SIGNED-IN USER.
 * RLS returns a row only for approved wholesale customers (and admins), so
 * retail customers and visitors simply get null. This is not a frontend check.
 */
export async function getWholesaleTerms(productId: string): Promise<WholesaleTerms | null> {
  if (!isSupabaseConfigured()) return null;

  const supabase = await createClient();
  const { data } = await supabase
    .from("product_wholesale_terms")
    .select("wholesale_price, min_wholesale_qty")
    .eq("product_id", productId)
    .maybeSingle();

  if (!data) return null;
  return { price: Number(data.wholesale_price), minQuantity: Number(data.min_wholesale_qty) };
}
