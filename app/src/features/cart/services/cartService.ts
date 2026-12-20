import { toSafeMessage } from "@/lib/errors";
import type { createClient } from "@/lib/supabase/server";
import type { CartLine } from "@/types/database";

type ServerClient = Awaited<ReturnType<typeof createClient>>;

/**
 * The signed-in customer's cart with SERVER-CALCULATED prices
 * (database function get_cart_pricing: retail vs approved-wholesale rules,
 * stock and availability are all decided in SQL, never in the browser).
 */
export async function fetchCartLines(supabase: ServerClient): Promise<CartLine[]> {
  const { data, error } = await supabase.rpc("get_cart_pricing");
  if (error) {
    toSafeMessage(error, "cart: get_cart_pricing");
    return [];
  }

  return ((data ?? []) as Record<string, unknown>[]).map((row) => ({
    cart_item_id: row.cart_item_id as string,
    variant_id: row.variant_id as string,
    product_id: row.product_id as string,
    product_name: row.product_name as string,
    product_slug: row.product_slug as string,
    color_name: row.color_name as string,
    color_hex: row.color_hex as string,
    quantity: Number(row.quantity),
    stock_suits: Number(row.stock_suits),
    unit_price: Number(row.unit_price),
    line_total: Number(row.line_total),
    tier: row.tier as CartLine["tier"],
    min_wholesale_qty: row.min_wholesale_qty === null ? null : Number(row.min_wholesale_qty),
    is_available: Boolean(row.is_available),
  }));
}
