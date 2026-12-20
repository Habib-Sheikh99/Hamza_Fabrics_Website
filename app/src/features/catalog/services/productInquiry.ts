import type { Product } from "../types";

interface ProductInquiryInput {
  product: Product;
  categoryName: string;
  colorName?: string | null;
}

/** Builds the plain-text WhatsApp message for a wholesale product inquiry. */
export function buildProductInquiryMessage({
  product,
  categoryName,
  colorName,
}: ProductInquiryInput): string {
  const lines = [
    "Hello! I am interested in purchasing the following product:",
    "",
    `Product: ${product.name}`,
    `Category: ${categoryName}`,
  ];

  if (colorName) {
    lines.push(`Available Color: ${colorName}`);
  }

  lines.push(
    `Product ID: ${product.sku}`,
    "",
    "Please provide wholesale pricing and minimum order quantity.",
    "",
    "Thank you!",
  );

  return lines.join("\n");
}
