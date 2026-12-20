import type { SearchParams } from "@/types";

export type CollectionGender = "men" | "women";

export interface CatalogFilters {
  q: string;
  /** Category slug, or null for all categories. */
  category: string | null;
  gender: CollectionGender | null;
}

const COLLECTION_GENDERS: readonly CollectionGender[] = ["men", "women"];

function firstValue(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? "";
  }
  return value ?? "";
}

/** Turns raw URL search params into validated catalog filters. */
export function parseProductFilters(params: SearchParams): CatalogFilters {
  const q = firstValue(params.q).trim().slice(0, 80);
  const category = firstValue(params.category).trim().toLowerCase();
  const gender = firstValue(params.gender).trim().toLowerCase();

  return {
    q,
    category: category || null,
    gender: COLLECTION_GENDERS.find((option) => option === gender) ?? null,
  };
}

/** Builds a /products URL from filters, optionally overriding some of them. */
export function buildProductsHref(
  filters: CatalogFilters,
  overrides: Partial<CatalogFilters> = {},
): string {
  const merged = { ...filters, ...overrides };
  const params = new URLSearchParams();

  if (merged.q) params.set("q", merged.q);
  if (merged.category) params.set("category", merged.category);
  if (merged.gender) params.set("gender", merged.gender);

  const queryString = params.toString();
  return queryString ? `/products?${queryString}` : "/products";
}
