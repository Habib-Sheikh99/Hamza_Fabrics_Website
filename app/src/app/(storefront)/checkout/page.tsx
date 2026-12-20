import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { GuestCartSync } from "@/features/cart/components/GuestCartSync";
import { fetchCartLines } from "@/features/cart/services/cartService";
import { CheckoutForm } from "@/features/checkout/components/CheckoutForm";
import { getBankDetails, getPublicStoreSettings } from "@/features/store/services/storeService";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false },
};

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const { user, profile } = await requireUser("/checkout");
  const supabase = await createClient();

  const [lines, settings, bank, addressesResult] = await Promise.all([
    fetchCartLines(supabase),
    getPublicStoreSettings(supabase),
    getBankDetails(supabase),
    supabase
      .from("addresses")
      .select("id, label, address_line, city, postal_code")
      .order("is_default", { ascending: false })
      .order("created_at", { ascending: false }),
  ]);

  const unavailable = lines.some((line) => !line.is_available);

  return (
    <>
      <GuestCartSync />
      <PageHeader
        eyebrow="Checkout"
        title="Checkout"
        description="Delivery within Pakistan. Quantities and prices are per suit."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Cart", href: "/cart" }, { label: "Checkout" }]}
      />
      <section className="py-12 sm:py-16">
        <Container>
          {lines.length === 0 ? (
            <div className="rounded-sm border bg-surface px-6 py-16 text-center">
              <p className="font-serif text-3xl font-medium">Your cart is empty</p>
              <Button href="/products" className="mt-6">
                Browse products
              </Button>
            </div>
          ) : unavailable ? (
            <div className="rounded-sm border bg-surface px-6 py-12 text-center">
              <p className="font-serif text-2xl font-medium">Some items need your attention</p>
              <p className="mt-3 text-foreground/70">
                Stock changed for an item in your cart. Please review it before checking out.
              </p>
              <Button href="/cart" className="mt-6">
                Review cart
              </Button>
            </div>
          ) : (
            <CheckoutForm
              lines={lines}
              settings={settings}
              bank={bank}
              defaults={{ name: profile.full_name, email: user.email ?? "", phone: profile.phone }}
              addresses={(addressesResult.data ?? []) as {
                id: string;
                label: string;
                address_line: string;
                city: string;
                postal_code: string;
              }[]}
            />
          )}
        </Container>
      </section>
    </>
  );
}
