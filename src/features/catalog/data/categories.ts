import { images } from "@/config/images";
import type { Category } from "../types";

/**
 * SAMPLE categories: replace or extend freely.
 * To add one: add an entry here, add its image to `config/images.ts`,
 * and set `category` to its slug on the products that belong to it.
 */
export const categories: Category[] = [
  {
    id: "cat-cotton",
    name: "Cotton",
    slug: "cotton",
    description: "Breathable, dependable cotton fabrics for everyday garments.",
    image: images.categories.cotton,
  },
  {
    id: "cat-lawn",
    name: "Lawn",
    slug: "lawn",
    description: "Light, airy lawn with a fine hand and a delicate finish.",
    image: images.categories.lawn,
  },
  {
    id: "cat-wash-wear",
    name: "Wash & Wear",
    slug: "wash-wear",
    description: "Easy-care fabrics that keep their shape through the day.",
    image: images.categories["wash-wear"],
  },
  {
    id: "cat-linen",
    name: "Linen",
    slug: "linen",
    description: "Naturally textured fabrics with a relaxed, breathable feel.",
    image: images.categories.linen,
  },
  {
    id: "cat-cambric",
    name: "Cambric",
    slug: "cambric",
    description: "Fine, smooth cambric with a crisp, tightly woven surface.",
    image: images.categories.cambric,
  },
];
