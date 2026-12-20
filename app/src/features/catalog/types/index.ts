export type Gender = "men" | "women" | "unisex";

export interface ProductColor {
  name: string;
  /** CSS hex color used for the swatch dot. */
  hex: string;
}

/** A colour variant. `stock` is counted in SUITS. */
export interface ProductVariant {
  id: string;
  colorName: string;
  hex: string;
  stock: number;
}

export interface ProductImage {
  src: string;
  alt: string;
}

export interface ProductSpecification {
  label: string;
  value: string;
}

/** Wholesale terms. Only returned to approved wholesale customers (enforced by RLS). */
export interface WholesaleTerms {
  /** PKR per suit. */
  price: number;
  /** Minimum quantity, in suits, for wholesale pricing. */
  minQuantity: number;
}

export interface Product {
  id: string;
  /** Human-readable product code shown to customers. */
  sku: string;
  name: string;
  slug: string;
  description: string;
  /** Slug of the product's Category. */
  category: string;
  gender: Gender;
  fabricType: string;
  availableColors: ProductColor[];
  variants: ProductVariant[];
  images: ProductImage[];
  featured: boolean;
  specifications: ProductSpecification[];
  /** Retail price in PKR PER SUIT. */
  price?: number;
  /** Total suits in stock across all colours. */
  totalStock: number;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
}

export interface ProductQuery {
  search?: string;
  /** Category slug. */
  category?: string;
  /** "men" and "women" also include unisex products. */
  gender?: Exclude<Gender, "unisex">;
  featured?: boolean;
  limit?: number;
}
