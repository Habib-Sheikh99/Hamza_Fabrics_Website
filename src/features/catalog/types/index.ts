export type Gender = "men" | "women" | "unisex";

export interface ProductColor {
  name: string;
  /** CSS hex color used for the swatch dot. */
  hex: string;
}

export interface ProductImage {
  src: string;
  alt: string;
}

export interface ProductSpecification {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  /** Slug of the product's Category. */
  category: string;
  gender: Gender;
  fabricType: string;
  availableColors: ProductColor[];
  images: ProductImage[];
  featured: boolean;
  specifications: ProductSpecification[];
  /** Optional. Only set when the business provides real pricing. */
  price?: number;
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
