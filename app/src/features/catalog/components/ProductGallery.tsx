"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/utils/cn";
import type { ProductImage } from "../types";

interface ProductGalleryProps {
  images: ProductImage[];
  productName: string;
}

export function ProductGallery({ images, productName }: ProductGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeImage = images[activeIndex];

  if (!activeImage) {
    return null;
  }

  return (
    <div className="space-y-4">
      <div className="relative aspect-[4/5] overflow-hidden rounded-sm bg-primary">
        <Image
          key={activeImage.src}
          src={activeImage.src}
          alt={activeImage.alt}
          fill
          priority
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="animate-fade-in object-cover"
        />
      </div>

      {images.length > 1 ? (
        <ul className="grid grid-cols-4 gap-3" aria-label={`${productName} images`}>
          {images.map((image, index) => (
            <li key={image.src}>
              <button
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={`Show image ${index + 1} of ${images.length}: ${image.alt}`}
                aria-pressed={index === activeIndex}
                className={cn(
                  "relative block aspect-square w-full overflow-hidden rounded-sm border-2 bg-primary transition-colors duration-300",
                  index === activeIndex ? "border-accent-dark" : "border-transparent hover:border-accent",
                )}
              >
                <Image src={image.src} alt="" fill sizes="120px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
