import Image from "next/image";
import Link from "next/link";
import type { Category } from "../types";

interface CategoryCardProps {
  category: Category;
}

export function CategoryCard({ category }: CategoryCardProps) {
  return (
    <Link
      href={`/categories/${category.slug}`}
      className="group relative block aspect-[3/4] overflow-hidden rounded-sm bg-primary"
    >
      <Image
        src={category.image}
        alt=""
        fill
        sizes="(min-width: 1024px) 20vw, (min-width: 768px) 33vw, 50vw"
        className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-foreground/65 via-foreground/10 to-transparent" aria-hidden="true" />
      <div className="absolute inset-x-0 bottom-0 p-4 text-white sm:p-5">
        <h3 className="font-serif text-2xl font-medium">{category.name}</h3>
        <span className="mt-1 inline-block text-xs uppercase tracking-[0.2em] text-white/85 transition-colors group-hover:text-white">
          View fabrics
        </span>
      </div>
    </Link>
  );
}
