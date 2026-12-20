import { RotateCcw } from "lucide-react";
import type { Metadata } from "next";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageHeader } from "@/components/shared/PageHeader";
import {
  ProductFilters,
  ProductGrid,
  getCategories,
  getProducts,
  parseProductFilters,
} from "@/features/catalog";
import type { SearchParams } from "@/types";

interface ProductsPageProps {
  searchParams: Promise<SearchParams>;
}

const GENDER_TITLES = {
  men: "Men\u2019s Collection",
  women: "Women\u2019s Collection",
} as const;

export async function generateMetadata({ searchParams }: ProductsPageProps): Promise<Metadata> {
  const { gender } = parseProductFilters(await searchParams);

  return {
    title: gender ? GENDER_TITLES[gender] : "All Products",
    description: "Browse our full range of fabrics. Search by name, fabric type or color.",
  };
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const filters = parseProductFilters(await searchParams);

  const [products, categories] = await Promise.all([
    getProducts({
      search: filters.q || undefined,
      category: filters.category ?? undefined,
      gender: filters.gender ?? undefined,
    }),
    getCategories(),
  ]);

  const title = filters.gender ? GENDER_TITLES[filters.gender] : "All Products";
  const hasActiveFilters = Boolean(filters.q || filters.category || filters.gender);

  return (
    <>
      <PageHeader
        eyebrow="Our Fabrics"
        title={title}
        description="Search by name, fabric type or color, or narrow the range with the filters below."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: title }]}
      />

      <Container className="py-12 sm:py-16">
        <ProductFilters filters={filters} categories={categories} />

        <div className="mt-10 flex items-center justify-between gap-4 border-b pb-4">
          <p className="text-sm text-foreground/70" aria-live="polite">
            {products.length} {products.length === 1 ? "fabric" : "fabrics"} found
          </p>
          {hasActiveFilters ? (
            <Button href="/products" variant="secondary">
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Clear filters
            </Button>
          ) : null}
        </div>

        <div className="mt-10">
          {products.length > 0 ? (
            <ProductGrid products={products} priorityCount={4} />
          ) : (
            <EmptyState
              title="No fabrics found"
              description="Try a different search term or remove some filters to see more of our range."
            >
              <Button href="/products" variant="primary">
                View all products
              </Button>
            </EmptyState>
          )}
        </div>
      </Container>
    </>
  );
}
