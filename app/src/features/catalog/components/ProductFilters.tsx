import { Search } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/utils/cn";
import { buildProductsHref, type CatalogFilters } from "../schemas/productFilters";
import type { Category } from "../types";

interface FilterChipProps {
  href: string;
  isActive: boolean;
  children: ReactNode;
}

function FilterChip({ href, isActive, children }: FilterChipProps) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={isActive ? "true" : undefined}
      className={cn(
        "inline-flex items-center rounded-full border px-4 py-2 text-sm transition-colors duration-300",
        isActive
          ? "border-accent-dark bg-accent-dark text-white"
          : "bg-background text-foreground/80 hover:border-accent hover:bg-primary/50",
      )}
    >
      {children}
    </Link>
  );
}

interface ProductFiltersProps {
  filters: CatalogFilters;
  categories: Category[];
}

/**
 * Search and filter controls. Everything is a plain link or GET form,
 * so the filter state lives in the URL and works without client-side JS.
 */
export function ProductFilters({ filters, categories }: ProductFiltersProps) {
  return (
    <div className="space-y-6">
      {/* `key` resets the input when the URL's query changes (e.g. "Clear filters"). */}
      <form action="/products" method="get" role="search" key={filters.q} className="relative max-w-xl">
        {filters.category ? <input type="hidden" name="category" value={filters.category} /> : null}
        {filters.gender ? <input type="hidden" name="gender" value={filters.gender} /> : null}

        <label htmlFor="product-search" className="sr-only">
          Search fabrics
        </label>
        <Search
          className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-foreground/50"
          aria-hidden="true"
        />
        <input
          id="product-search"
          name="q"
          type="search"
          defaultValue={filters.q}
          placeholder="Search by name, fabric or color"
          className="w-full rounded-sm border bg-background py-3.5 pl-12 pr-28 text-sm placeholder:text-foreground/45 focus:border-accent-dark"
        />
        <button
          type="submit"
          className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-sm bg-accent-dark px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-foreground"
        >
          Search
        </button>
      </form>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by collection">
          <span className="mr-2 text-xs font-medium uppercase tracking-[0.2em] text-foreground/60">
            Collection
          </span>
          <FilterChip href={buildProductsHref(filters, { gender: null })} isActive={filters.gender === null}>
            All
          </FilterChip>
          <FilterChip href={buildProductsHref(filters, { gender: "men" })} isActive={filters.gender === "men"}>
            Men&rsquo;s
          </FilterChip>
          <FilterChip
            href={buildProductsHref(filters, { gender: "women" })}
            isActive={filters.gender === "women"}
          >
            Women&rsquo;s
          </FilterChip>
        </div>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by fabric category">
          <span className="mr-2 text-xs font-medium uppercase tracking-[0.2em] text-foreground/60">
            Fabric
          </span>
          <FilterChip href={buildProductsHref(filters, { category: null })} isActive={filters.category === null}>
            All
          </FilterChip>
          {categories.map((category) => (
            <FilterChip
              key={category.slug}
              href={buildProductsHref(filters, { category: category.slug })}
              isActive={filters.category === category.slug}
            >
              {category.name}
            </FilterChip>
          ))}
        </div>
      </div>
    </div>
  );
}
