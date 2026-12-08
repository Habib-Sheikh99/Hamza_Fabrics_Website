import { getSwatchImage, type SwatchTone } from "@/config/images";
import type { Product, ProductColor, ProductImage } from "../types";

/** Shared color palette. Each tone has a matching placeholder swatch image. */
const palette: Record<SwatchTone, ProductColor> = {
  black: { name: "Black", hex: "#1F1F1F" },
  ivory: { name: "Ivory", hex: "#F4EFE4" },
  oat: { name: "Oat", hex: "#D9CDB8" },
  sage: { name: "Sage", hex: "#A9B8A3" },
  navy: { name: "Navy", hex: "#28344F" },
  blush: { name: "Blush", hex: "#E6C9C3" },
  olive: { name: "Olive", hex: "#7D8365" },
  stone: { name: "Stone", hex: "#A8A39A" },
  sand: { name: "Sand", hex: "#CDB892" },
  clay: { name: "Clay", hex: "#B07A62" },
};

/** Builds matching `availableColors` and `images` from a list of tones. */
function swatches(
  productName: string,
  tones: SwatchTone[],
): { availableColors: ProductColor[]; images: ProductImage[] } {
  return {
    availableColors: tones.map((tone) => palette[tone]),
    images: tones.map((tone) => ({
      src: getSwatchImage(tone),
      alt: `${productName} in ${palette[tone].name}`,
    })),
  };
}

/**
 * SAMPLE products. All names, descriptions and specifications are placeholders.
 * No prices, minimum quantities or stock levels are invented: add `price`
 * only when the business provides it. Replace this file with a database
 * query in `services/catalogService.ts` when a backend is introduced.
 */
export const products: Product[] = [
  {
    id: "FAB-001",
    name: "Premium Plain Cotton",
    slug: "premium-plain-cotton",
    description:
      "A smooth, dependable plain cotton with a soft hand and a clean finish. A versatile everyday base for shirts, kurtas and a wide range of garments.",
    category: "cotton",
    gender: "unisex",
    fabricType: "Plain Cotton",
    ...swatches("Premium Plain Cotton", ["black", "ivory", "navy"]),
    featured: true,
    specifications: [
      { label: "Fabric Type", value: "Plain Cotton" },
      { label: "Composition", value: "Cotton" },
      { label: "Weave", value: "Plain" },
      { label: "Hand Feel", value: "Soft and smooth" },
      { label: "Suitable For", value: "Shirts, kurtas, everyday wear" },
      { label: "Width & Weight", value: "Available on request" },
    ],
  },
  {
    id: "FAB-002",
    name: "Soft Wash & Wear",
    slug: "soft-wash-and-wear",
    description:
      "A practical, easy-care fabric with a smooth, lightly structured drape. Well suited to shirts and trousers that need to look composed through a long day.",
    category: "wash-wear",
    gender: "men",
    fabricType: "Wash & Wear",
    ...swatches("Soft Wash & Wear", ["navy", "stone", "olive", "sand"]),
    featured: true,
    specifications: [
      { label: "Fabric Type", value: "Wash & Wear" },
      { label: "Weave", value: "Plain" },
      { label: "Hand Feel", value: "Smooth with light body" },
      { label: "Suitable For", value: "Shirts, trousers, uniforms" },
      { label: "Care", value: "Easy care" },
      { label: "Width & Weight", value: "Available on request" },
    ],
  },
  {
    id: "FAB-003",
    name: "Fine Cotton Lawn",
    slug: "fine-cotton-lawn",
    description:
      "A light, airy lawn with a delicate hand and a fine finish. Chosen for flowing, breathable garments in soft seasonal shades.",
    category: "lawn",
    gender: "women",
    fabricType: "Cotton Lawn",
    ...swatches("Fine Cotton Lawn", ["blush", "sage", "ivory", "clay"]),
    featured: true,
    specifications: [
      { label: "Fabric Type", value: "Cotton Lawn" },
      { label: "Composition", value: "Cotton" },
      { label: "Weave", value: "Plain, fine count" },
      { label: "Hand Feel", value: "Light and airy" },
      { label: "Suitable For", value: "Dresses, suits, scarves" },
      { label: "Width & Weight", value: "Available on request" },
    ],
  },
  {
    id: "FAB-004",
    name: "Natural Linen Blend",
    slug: "natural-linen-blend",
    description:
      "A textured, linen-style fabric with a relaxed, natural character. It gains softness with wear and suits easy, breathable silhouettes.",
    category: "linen",
    gender: "unisex",
    fabricType: "Linen Blend",
    ...swatches("Natural Linen Blend", ["oat", "sand", "olive", "stone"]),
    featured: true,
    specifications: [
      { label: "Fabric Type", value: "Linen Blend" },
      { label: "Weave", value: "Plain, slub texture" },
      { label: "Hand Feel", value: "Textured and breathable" },
      { label: "Suitable For", value: "Shirts, dresses, casual wear" },
      { label: "Care", value: "Refer to care label" },
      { label: "Width & Weight", value: "Available on request" },
    ],
  },
  {
    id: "FAB-005",
    name: "Classic Cambric",
    slug: "classic-cambric",
    description:
      "A fine, tightly woven cambric with a crisp, smooth surface. Suited to light shirting, linings and delicate garments.",
    category: "cambric",
    gender: "women",
    fabricType: "Cambric",
    ...swatches("Classic Cambric", ["ivory", "blush", "sage"]),
    featured: false,
    specifications: [
      { label: "Fabric Type", value: "Cambric" },
      { label: "Weave", value: "Plain, tight" },
      { label: "Hand Feel", value: "Crisp and smooth" },
      { label: "Suitable For", value: "Light shirting, linings, blouses" },
      { label: "Width & Weight", value: "Available on request" },
    ],
  },
  {
    id: "FAB-006",
    name: "Everyday Cotton Twill",
    slug: "everyday-cotton-twill",
    description:
      "A sturdy twill with a subtle diagonal weave and dependable body, suited to trousers, jackets and work-ready garments.",
    category: "cotton",
    gender: "men",
    fabricType: "Cotton Twill",
    ...swatches("Everyday Cotton Twill", ["navy", "stone", "olive"]),
    featured: false,
    specifications: [
      { label: "Fabric Type", value: "Cotton Twill" },
      { label: "Composition", value: "Cotton" },
      { label: "Weave", value: "Twill" },
      { label: "Hand Feel", value: "Sturdy with good body" },
      { label: "Suitable For", value: "Trousers, jackets, workwear" },
      { label: "Width & Weight", value: "Available on request" },
    ],
  },
  {
    id: "FAB-007",
    name: "Crisp Linen Shirting",
    slug: "crisp-linen-shirting",
    description:
      "A lighter linen-style shirting with a clean, crisp look. A natural choice for warm-weather shirts and relaxed formal wear.",
    category: "linen",
    gender: "men",
    fabricType: "Linen Shirting",
    ...swatches("Crisp Linen Shirting", ["ivory", "sand", "sage"]),
    featured: false,
    specifications: [
      { label: "Fabric Type", value: "Linen Shirting" },
      { label: "Weave", value: "Plain" },
      { label: "Hand Feel", value: "Crisp and breathable" },
      { label: "Suitable For", value: "Shirts, summer wear" },
      { label: "Width & Weight", value: "Available on request" },
    ],
  },
  {
    id: "FAB-008",
    name: "Soft Pastel Lawn",
    slug: "soft-pastel-lawn",
    description:
      "A gentle lawn in muted pastel tones, light to wear and easy to work with. A dependable choice for seasonal womenswear.",
    category: "lawn",
    gender: "women",
    fabricType: "Cotton Lawn",
    ...swatches("Soft Pastel Lawn", ["blush", "oat", "sage", "ivory"]),
    featured: false,
    specifications: [
      { label: "Fabric Type", value: "Cotton Lawn" },
      { label: "Composition", value: "Cotton" },
      { label: "Weave", value: "Plain, fine count" },
      { label: "Hand Feel", value: "Soft and light" },
      { label: "Suitable For", value: "Dresses, suits, dupattas" },
      { label: "Width & Weight", value: "Available on request" },
    ],
  },
];
