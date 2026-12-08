import { env } from "@/lib/env";
import { images } from "./images";

/** Core brand details. PLACEHOLDER values are marked and must be replaced. */
export const siteConfig = {
  // PLACEHOLDER: replace with the real business name.
  name: "Hamza Fabrics",
  logoPrimary: "Hamza",
  logoSecondary: "Fabrics",
  tagline: "Elegance Begins With the Fabric.",
  description:
    "Quality fabrics, timeless colors, and carefully selected collections for wholesale buyers. Browse our range and inquire directly on WhatsApp.",
  url: env.siteUrl,
  // PLACEHOLDER: only used when a product has a `price`. No prices are set today.
  currency: "PKR",
  ogImage: images.hero,
} as const;
