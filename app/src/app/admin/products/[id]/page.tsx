import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import {
  deleteProductAction,
  deleteProductImageAction,
  deleteVariantAction,
} from "@/features/admin/actions";
import { ImageUploader, ProductForm, VariantForm } from "@/features/admin/components/AdminForms";
import { createClient } from "@/lib/supabase/server";
import { resolveImageUrl } from "@/lib/storage";

export const metadata: Metadata = { title: "Edit product" };

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
}

interface ProductRow {
  id: string;
  name: string;
  slug: string;
  sku: string | null;
  description: string;
  category_id: string | null;
  gender: "men" | "women" | "unisex";
  fabric_type: string;
  specifications: { label: string; value: string }[] | null;
  retail_price: number | null;
  status: "draft" | "published" | "archived";
  featured: boolean;
  product_variants: {
    id: string;
    color_name: string;
    color_hex: string;
    stock_suits: number;
    low_stock_threshold: number;
    sort_order: number;
  }[];
  product_images: { id: string; path: string; alt: string; variant_id: string | null; sort_order: number }[];
  product_collections: { collection_id: string }[];
  product_wholesale_terms: { wholesale_price: number; min_wholesale_qty: number } | { wholesale_price: number; min_wholesale_qty: number }[] | null;
}

export default async function EditProductPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const { created } = await searchParams;
  if (!z.string().uuid().safeParse(id).success) notFound();

  const supabase = await createClient();
  const [{ data }, { data: categories }, { data: collections }] = await Promise.all([
    supabase
      .from("products")
      .select(
        "id, name, slug, sku, description, category_id, gender, fabric_type, specifications, retail_price, status, featured, " +
          "product_variants(id, color_name, color_hex, stock_suits, low_stock_threshold, sort_order), " +
          "product_images(id, path, alt, variant_id, sort_order), " +
          "product_collections(collection_id), " +
          "product_wholesale_terms(wholesale_price, min_wholesale_qty)",
      )
      .eq("id", id)
      .maybeSingle(),
    supabase.from("categories").select("id, name").order("name"),
    supabase.from("collections").select("id, name").order("name"),
  ]);
  if (!data) notFound();

  const product = data as unknown as ProductRow;
  const variants = [...product.product_variants].sort((a, b) => a.sort_order - b.sort_order);
  const images = [...product.product_images].sort((a, b) => a.sort_order - b.sort_order);
  const terms = Array.isArray(product.product_wholesale_terms)
    ? product.product_wholesale_terms[0]
    : product.product_wholesale_terms;

  return (
    <div className="max-w-4xl space-y-12">
      <div>
        <Link href="/admin/products" className="text-sm text-accent-dark underline-offset-4 hover:underline">
          &larr; Products
        </Link>
        <h1 className="mt-4 font-serif text-4xl font-medium">{product.name}</h1>
        {created === "1" ? (
          <p role="status" className="mt-4 rounded-sm border border-success/40 bg-success/10 px-4 py-3 text-sm text-success">
            Product created. Now add its colours and images below, then publish it.
          </p>
        ) : null}
      </div>

      <section className="rounded-sm border bg-surface p-6 sm:p-8">
        <h2 className="mb-6 font-serif text-2xl font-medium">Details and pricing</h2>
        <ProductForm
          values={{
            id: product.id,
            name: product.name,
            slug: product.slug,
            sku: product.sku ?? "",
            description: product.description,
            categoryId: product.category_id ?? "",
            gender: product.gender,
            fabricType: product.fabric_type,
            specifications: (product.specifications ?? []).map((spec) => `${spec.label}: ${spec.value}`).join("\n"),
            retailPrice: product.retail_price === null ? "" : String(product.retail_price),
            wholesalePrice: terms ? String(terms.wholesale_price) : "",
            minWholesaleQty: terms ? String(terms.min_wholesale_qty) : "",
            status: product.status,
            featured: product.featured,
            collectionIds: product.product_collections.map((row) => row.collection_id),
          }}
          categories={(categories ?? []) as { id: string; name: string }[]}
          collections={(collections ?? []) as { id: string; name: string }[]}
        />
      </section>

      <section className="rounded-sm border bg-surface p-6 sm:p-8">
        <h2 className="font-serif text-2xl font-medium">Colours and stock (in suits)</h2>
        <p className="mt-1 text-sm text-foreground/70">Each colour has its own stock. Customers can never order more than this.</p>
        <div className="mt-6 space-y-6 divide-y">
          {variants.map((variant) => (
            <div key={variant.id} className="pt-6 first:pt-0">
              <div className="flex items-start gap-3">
                <span
                  className="mt-7 h-6 w-6 shrink-0 rounded-full border"
                  style={{ backgroundColor: variant.color_hex }}
                  aria-hidden="true"
                />
                <div className="flex-1">
                  <VariantForm
                    productId={product.id}
                    variant={{
                      id: variant.id,
                      colorName: variant.color_name,
                      colorHex: variant.color_hex,
                      stock: variant.stock_suits,
                      lowStock: variant.low_stock_threshold,
                    }}
                  />
                  <form action={deleteVariantAction} className="mt-2">
                    <input type="hidden" name="id" value={variant.id} />
                    <input type="hidden" name="productId" value={product.id} />
                    <button type="submit" className="text-xs text-foreground/60 underline-offset-4 hover:text-danger hover:underline">
                      Remove colour
                    </button>
                  </form>
                </div>
              </div>
            </div>
          ))}
          <div className="pt-6 first:pt-0">
            <h3 className="mb-3 text-sm font-medium">Add a colour</h3>
            <VariantForm productId={product.id} />
          </div>
        </div>
      </section>

      <section className="rounded-sm border bg-surface p-6 sm:p-8">
        <h2 className="font-serif text-2xl font-medium">Images</h2>
        {images.length > 0 ? (
          <ul className="mt-5 grid gap-4 sm:grid-cols-3">
            {images.map((image) => (
              <li key={image.id} className="rounded-sm border p-2">
                <div className="relative aspect-square overflow-hidden rounded-sm bg-primary/40">
                  <Image
                    src={resolveImageUrl(image.path)}
                    alt={image.alt || product.name}
                    fill
                    sizes="200px"
                    className="object-cover"
                  />
                </div>
                <p className="mt-2 truncate text-xs text-foreground/70">{image.alt || "No description"}</p>
                <form action={deleteProductImageAction} className="mt-1">
                  <input type="hidden" name="id" value={image.id} />
                  <input type="hidden" name="productId" value={product.id} />
                  <button type="submit" className="text-xs text-foreground/60 underline-offset-4 hover:text-danger hover:underline">
                    Delete
                  </button>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-foreground/70">No images yet.</p>
        )}
        <div className="mt-6 border-t pt-6">
          <ImageUploader
            productId={product.id}
            variants={variants.map((variant) => ({ id: variant.id, colorName: variant.color_name }))}
          />
        </div>
      </section>

      <section className="rounded-sm border border-danger/30 p-6">
        <h2 className="font-serif text-xl font-medium text-danger">Delete product</h2>
        <p className="mt-1 text-sm text-foreground/70">
          Past orders keep their own record of this product. To just hide it, set the status to Archived instead.
        </p>
        <form action={deleteProductAction} className="mt-4">
          <input type="hidden" name="id" value={product.id} />
          <button
            type="submit"
            className="rounded-sm border border-danger px-4 py-2 text-sm text-danger transition-colors hover:bg-danger hover:text-white"
          >
            Delete permanently
          </button>
        </form>
      </section>
    </div>
  );
}
