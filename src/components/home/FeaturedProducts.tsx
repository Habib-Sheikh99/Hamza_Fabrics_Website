import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getFeaturedProducts } from "@/features/catalog/services/catalogService";
import { ProductGrid } from "@/features/catalog/components/ProductGrid";

export async function FeaturedProducts() {
  const products = await getFeaturedProducts(4);

  if (products.length === 0) {
    return null;
  }

  return (
    <Section>
      <Reveal>
        <SectionHeading
          eyebrow="Featured"
          title="Selected Fabrics"
          description="A glimpse of our carefully chosen collection, ready for wholesale inquiry."
        />
      </Reveal>

      <Reveal className="mt-12 sm:mt-14">
        <ProductGrid products={products} />
      </Reveal>

      <div className="mt-12 text-center">
        <Button href="/products" variant="outline">
          View All Products
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </Section>
  );
}
