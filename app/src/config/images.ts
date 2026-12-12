/**
 * Every image path used by the site lives here, so replacing a placeholder
 * with a real photograph is a one-line change (or just overwrite the file).
 *
 * Placeholders are SVG fabric textures. Real photos can be .jpg/.webp/.png:
 * Next.js optimises those automatically.
 */

export const SWATCH_TONES = [
  "black",
  "ivory",
  "oat",
  "sage",
  "navy",
  "blush",
  "olive",
  "stone",
  "sand",
  "clay",
] as const;

export type SwatchTone = (typeof SWATCH_TONES)[number];

export const images = {
  hero: "/images/banners/hero.svg",
  about: "/images/banners/about.svg",
  collections: {
    men: "/images/banners/collection-men.svg",
    women: "/images/banners/collection-women.svg",
  },
  categories: {
    cotton: "/images/categories/cotton.svg",
    lawn: "/images/categories/lawn.svg",
    "wash-wear": "/images/categories/wash-wear.svg",
    linen: "/images/categories/linen.svg",
    cambric: "/images/categories/cambric.svg",
  },
} as const;

/** Placeholder product photo: a plain swatch in the given tone. */
export function getSwatchImage(tone: SwatchTone): string {
  return `/images/products/swatch-${tone}.svg`;
}
