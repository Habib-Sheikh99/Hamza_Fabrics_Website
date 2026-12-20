import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageHeader } from "@/components/shared/PageHeader";
import {
  ProductGrid,
  getCategories,
  getCategoryBySlug,
  getProducts,
} from "@/features/catalog";

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
}

// Re-generate every minute so new products and categories appear without a redeploy.
export const revalidate = 60;

export async function generateStaticParams() {
  const categories = await getCategories();
  return categories.map((category) => ({ slug: category.slug }));
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);

  if (!category) {
    return { title: "Category not found" };
  }

  return {
    title: `${category.name} Fabrics`,
    description: category.description,
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);

  if (!category) {
    notFound();
  }

  const products = await getProducts({ category: category.slug });

  return (
    <>
      <PageHeader
        eyebrow="Fabric Category"
        title={category.name}
        description={category.description}
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Products", href: "/products" },
          { label: category.name },
        ]}
      />

      <Container className="py-12 sm:py-16">
        {products.length > 0 ? (
          <ProductGrid products={products} priorityCount={4} />
        ) : (
          <EmptyState
            title="No fabrics in this category yet"
            description="We're adding new fabrics regularly. Browse the full range in the meantime."
          >
            <Button href="/products">View all products</Button>
          </EmptyState>
        )}
      </Container>
    </>
  );
}
