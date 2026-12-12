import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { setProductStatusAction } from "@/features/admin/actions";
import { StatusBadge } from "@/features/orders/components/StatusBadge";
import { createClient } from "@/lib/supabase/server";
import { formatPkr } from "@/utils/money";

export const metadata: Metadata = { title: "Products" };

interface Row {
  id: string;
  name: string;
  sku: string | null;
  status: "draft" | "published" | "archived";
  featured: boolean;
  retail_price: number | null;
  product_variants: { stock_suits: number; low_stock_threshold: number }[] | null;
}

export default async function AdminProductsPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("products")
    .select("id, name, sku, status, featured, retail_price, product_variants(stock_suits, low_stock_threshold)")
    .order("created_at", { ascending: false });
  const products = (data ?? []) as Row[];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-4xl font-medium">Products</h1>
        <Button href="/admin/products/new">Add product</Button>
      </div>

      {products.length === 0 ? (
        <p className="mt-8 rounded-sm border bg-surface p-8 text-center text-foreground/70">
          No products yet. Add your first product, or run the optional sample-catalogue migration.
        </p>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-sm border">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="bg-ink text-white">
              <tr>
                <th className="px-4 py-3 font-medium">Product</th>
                <th className="px-4 py-3 font-medium">Retail / suit</th>
                <th className="px-4 py-3 font-medium">Stock (suits)</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y bg-surface">
              {products.map((product) => {
                const variants = product.product_variants ?? [];
                const stock = variants.reduce((sum, variant) => sum + variant.stock_suits, 0);
                const low = variants.some((variant) => variant.stock_suits <= variant.low_stock_threshold);
                return (
                  <tr key={product.id}>
                    <td className="px-4 py-3">
                      <Link
                        href={`/admin/products/${product.id}`}
                        className="font-medium underline-offset-4 hover:underline"
                      >
                        {product.name}
                      </Link>
                      {product.featured ? <span className="ml-2 text-xs text-accent-dark">Featured</span> : null}
                      <p className="text-xs text-foreground/60">{product.sku ?? "No SKU"}</p>
                    </td>
                    <td className="px-4 py-3">
                      {product.retail_price === null ? (
                        <span className="text-warning">Not set</span>
                      ) : (
                        formatPkr(Number(product.retail_price))
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {stock}
                      {low ? <span className="ml-2 text-xs text-warning">Low stock</span> : null}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        status={product.status === "published" ? "paid" : product.status === "draft" ? "pending" : "refunded"}
                        label={product.status[0].toUpperCase() + product.status.slice(1)}
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <form action={setProductStatusAction} className="inline">
                        <input type="hidden" name="id" value={product.id} />
                        <input
                          type="hidden"
                          name="status"
                          value={product.status === "published" ? "draft" : "published"}
                        />
                        <button
                          type="submit"
                          className="text-sm text-accent-dark underline-offset-4 hover:underline"
                        >
                          {product.status === "published" ? "Unpublish" : "Publish"}
                        </button>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
