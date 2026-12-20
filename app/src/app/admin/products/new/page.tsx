import type { Metadata } from "next";
import Link from "next/link";
import { ProductForm } from "@/features/admin/components/AdminForms";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "New product" };

export default async function NewProductPage() {
  const supabase = await createClient();
  const [{ data: categories }, { data: collections }] = await Promise.all([
    supabase.from("categories").select("id, name").order("name"),
    supabase.from("collections").select("id, name").order("name"),
  ]);

  return (
    <div className="max-w-3xl">
      <Link href="/admin/products" className="text-sm text-accent-dark underline-offset-4 hover:underline">
        &larr; Products
      </Link>
      <h1 className="mt-4 font-serif text-4xl font-medium">New product</h1>
      <p className="mt-2 text-sm text-foreground/70">
        Save the product first, then add colours (with stock in suits) and images.
      </p>
      <div className="mt-8 rounded-sm border bg-surface p-6 sm:p-8">
        <ProductForm
          values={{
            name: "",
            slug: "",
            sku: "",
            description: "",
            categoryId: "",
            gender: "unisex",
            fabricType: "",
            specifications: "",
            retailPrice: "",
            wholesalePrice: "",
            minWholesaleQty: "",
            status: "draft",
            featured: false,
            collectionIds: [],
          }}
          categories={(categories ?? []) as { id: string; name: string }[]}
          collections={(collections ?? []) as { id: string; name: string }[]}
        />
      </div>
    </div>
  );
}
