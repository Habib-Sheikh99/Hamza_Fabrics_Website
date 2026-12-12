import { env } from "@/lib/env";

export const PRODUCT_IMAGES_BUCKET = "product-images";
export const PAYMENT_RECEIPTS_BUCKET = "payment-receipts";

/**
 * Resolves a stored image path. Site-relative paths ("/images/...") are used as-is
 * (the original placeholder swatches); anything else is a path in the public
 * `product-images` Supabase Storage bucket.
 */
export function resolveImageUrl(path: string): string {
  if (path.startsWith("/") || path.startsWith("http")) return path;
  return `${env.supabaseUrl}/storage/v1/object/public/${PRODUCT_IMAGES_BUCKET}/${path}`;
}
