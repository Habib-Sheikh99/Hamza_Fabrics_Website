import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
import { ContactDetails } from "@/components/shared/ContactDetails";
import { AddToCart } from "@/features/cart/components/AddToCart";
import {
  ProductGallery,
  ProductGrid,
  ProductSpecifications,
  WholesalePanel,
  getCategoryBySlug,
  getProductBySlug,
  getRelatedProducts,
} from "@/features/catalog";
import { getWholesaleTerms } from "@/features/catalog/services/catalogService";
import { getCurrentProfile, isWholesale } from "@/lib/auth";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

// Rendered per request: wholesale pricing depends on who is signed in.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    return { title: "Product not found" };
  }

  const [primaryImage] = product.images;

  return {
    title: product.name,
    description: product.description,
    openGraph: {
      title: product.name,
      description: product.description,
      images: primaryImage ? [primaryImage.src] : undefined,
    },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    notFound();
  }

  const [category, relatedProducts, profile] = await Promise.all([
    getCategoryBySlug(product.category),
    getRelatedProducts(product, 4),
    getCurrentProfile(),
  ]);
  const categoryName = category?.name ?? product.category;
  // RLS only returns wholesale terms to approved wholesale customers (and admins).
  // Admins browsing the shop still see retail pricing here.
  const wholesaleTerms = isWholesale(profile) ? await getWholesaleTerms(product.id) : null;

  return (
    <>
      <Container className="pb-16 pt-8 sm:pb-20 sm:pt-10">
        <Breadcrumbs
          className="mb-8"
          items={[
            { label: "Home", href: "/" },
            { label: "Products", href: "/products" },
            ...(category ? [{ label: category.name, href: `/categories/${category.slug}` }] : []),
            { label: product.name },
          ]}
        />

        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <ProductGallery images={product.images} productName={product.name} />

          <div className="lg:py-2">
            <Link
              href={`/categories/${product.category}`}
              className="text-xs font-medium uppercase tracking-[0.24em] text-accent-dark transition-colors hover:text-foreground"
            >
              {categoryName}
            </Link>
            <h1 className="mt-3 font-serif text-4xl font-medium leading-tight sm:text-5xl">{product.name}</h1>
            <p className="mt-2 text-sm text-foreground/60">
              {product.fabricType} &middot; Product ID: {product.sku}
            </p>

            <p className="mt-6 text-base leading-relaxed text-foreground/75 sm:text-lg">
              {product.description}
            </p>

            <div className="mt-8 border-t pt-8">
              <AddToCart
                productName={product.name}
                variants={product.variants}
                retailPrice={product.price}
                wholesale={wholesaleTerms}
              />
            </div>

            <div className="mt-8 border-t pt-8">
              <WholesalePanel product={product} categoryName={categoryName} hideColorPicker />
            </div>

            <div className="mt-10 rounded-sm bg-primary/40 p-6">
              <h2 className="font-serif text-xl font-medium">Prefer to talk it through?</h2>
              <ContactDetails include={["phone", "email"]} className="mt-5" />
            </div>
          </div>
        </div>

        <div className="mt-16 max-w-3xl sm:mt-20">
          <h2 className="font-serif text-3xl font-medium">Specifications</h2>
          <div className="mt-6">
            <ProductSpecifications specifications={product.specifications} />
          </div>
        </div>
      </Container>

      {relatedProducts.length > 0 ? (
        <Section tone="muted">
          <SectionHeading eyebrow="You may also like" title="Related Fabrics" />
          <div className="mt-12">
            <ProductGrid products={relatedProducts} />
          </div>
        </Section>
      ) : null}

      <Container className="py-10">
        <Link
          href="/products"
          className="inline-flex items-center gap-2 text-sm font-medium text-foreground/75 transition-colors hover:text-accent-dark"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to all products
        </Link>
      </Container>
    </>
  );
}
