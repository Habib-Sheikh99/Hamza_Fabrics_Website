import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/PageHeader";
import { Container } from "@/components/ui/Container";
import { CartView } from "@/features/cart/components/CartView";

export const metadata: Metadata = {
  title: "Your cart",
  robots: { index: false },
};

export default function CartPage() {
  return (
    <>
      <PageHeader
        eyebrow="Cart"
        title="Your cart"
        description="Quantities are counted in suits. Final prices are confirmed at checkout."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Cart" }]}
      />
      <section className="py-12 sm:py-16">
        <Container>
          <CartView />
        </Container>
      </section>
    </>
  );
}
