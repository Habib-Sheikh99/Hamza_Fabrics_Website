import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import { formatPrice } from "@/utils/format";
import type { Product } from "../types";
import { ColorSwatches } from "./ColorSwatches";

interface ProductCardProps {
  product: Product;
  priority?: boolean;
}

export function ProductCard({ product, priority = false }: ProductCardProps) {
  const [primaryImage] = product.images;

  return (
    <article className="group">
      <Link href={`/products/${product.slug}`} className="block">
        <div className="relative aspect-[4/5] overflow-hidden rounded-sm bg-primary">
          {primaryImage ? (
            <Image
              src={primaryImage.src}
              alt={primaryImage.alt}
              fill
              priority={priority}
              sizes="(min-width: 1024px) 25vw, 50vw"
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            />
          ) : null}
        </div>

        <div className="mt-4 space-y-2">
          <p className="text-[0.7rem] font-medium uppercase tracking-[0.2em] text-accent-dark">
            {product.fabricType}
          </p>
          <h3 className="font-serif text-xl font-medium leading-snug sm:text-2xl">{product.name}</h3>

          <div className="flex items-center justify-between gap-3">
            <ColorSwatches colors={product.availableColors} />
            {product.price !== undefined ? (
              <p className="text-sm font-medium">{formatPrice(product.price, siteConfig.currency)}</p>
            ) : null}
          </div>

          <span className="inline-flex items-center gap-1.5 pt-1 text-sm font-medium text-foreground/80 transition-colors group-hover:text-accent-dark">
            View Details
            <ArrowRight
              className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
              aria-hidden="true"
            />
          </span>
        </div>
      </Link>
    </article>
  );
}
