"use server";

import { z } from "zod";
import { fail, toSafeMessage, type ActionResult } from "@/lib/errors";
import { createPublicClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import type { CartLine } from "@/types/database";
import { fetchCartLines } from "./services/cartService";

/**
 * Cart server actions.
 *
 *  - Signed-in customers: the cart lives in the `carts` / `cart_items` tables
 *    (RLS: a customer can only touch their own cart).
 *  - Guests: the browser keeps [{variantId, quantity}] in localStorage and sends
 *    it here only to get PRICES back. Prices are always calculated on the server.
 *
 * Quantities are counted in SUITS.
 */

const MAX_QTY = 1000;

const uuid = z.string().uuid();
const quantity = z.number().int().min(1).max(MAX_QTY);
const guestItemsSchema = z
  .array(z.object({ variantId: uuid, quantity }))
  .max(100);

export interface GuestCartItem {
  variantId: string;
  quantity: number;
}

export interface CartSnapshot {
  authenticated: boolean;
  lines: CartLine[];
  /** Total suits in the cart. */
  count: number;
}

async function getUserAndClient() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
}

type ServerClient = Awaited<ReturnType<typeof createClient>>;

async function ensureCart(supabase: ServerClient, userId: string): Promise<string | null> {
  const existing = await supabase.from("carts").select("id").eq("user_id", userId).maybeSingle();
  if (existing.data) return existing.data.id as string;

  const created = await supabase.from("carts").insert({ user_id: userId }).select("id").single();
  if (created.data) return created.data.id as string;

  // Lost a race with a parallel request: read the row that won.
  const retry = await supabase.from("carts").select("id").eq("user_id", userId).maybeSingle();
  return (retry.data?.id as string | undefined) ?? null;
}

interface VariantStock {
  stock_suits: number;
  color_name: string;
  products: { name: string; status: string } | { name: string; status: string }[] | null;
}

/** Reads a variant through RLS. Draft/archived products are invisible to customers. */
async function readVariant(supabase: ServerClient, variantId: string): Promise<VariantStock | null> {
  const { data } = await supabase
    .from("product_variants")
    .select("stock_suits, color_name, products(name, status)")
    .eq("id", variantId)
    .maybeSingle();
  return (data as VariantStock | null) ?? null;
}

function productOf(variant: VariantStock) {
  return Array.isArray(variant.products) ? variant.products[0] : variant.products;
}

function sumQuantity(lines: { quantity: number }[]): number {
  return lines.reduce((total, line) => total + line.quantity, 0);
}

/** Guest cart preview: retail prices from the database, never from the browser. */
async function previewGuestCart(items: GuestCartItem[]): Promise<CartLine[]> {
  if (items.length === 0) return [];

  const supabase = createPublicClient();
  const { data } = await supabase
    .from("product_variants")
    .select("id, color_name, color_hex, stock_suits, products(id, name, slug, retail_price, status)")
    .in(
      "id",
      items.map((item) => item.variantId),
    );

  const byId = new Map<string, Record<string, unknown>>();
  for (const row of (data ?? []) as Record<string, unknown>[]) byId.set(row.id as string, row);

  const lines: CartLine[] = [];
  for (const item of items) {
    const row = byId.get(item.variantId);
    if (!row) continue;
    const productRaw = row.products as Record<string, unknown> | Record<string, unknown>[] | null;
    const product = Array.isArray(productRaw) ? productRaw[0] : productRaw;
    if (!product || product.retail_price === null) continue;

    const unitPrice = Number(product.retail_price);
    const stock = Number(row.stock_suits);
    lines.push({
      cart_item_id: item.variantId,
      variant_id: item.variantId,
      product_id: product.id as string,
      product_name: product.name as string,
      product_slug: product.slug as string,
      color_name: row.color_name as string,
      color_hex: row.color_hex as string,
      quantity: item.quantity,
      stock_suits: stock,
      unit_price: unitPrice,
      line_total: unitPrice * item.quantity,
      tier: "retail",
      min_wholesale_qty: null,
      is_available: stock >= item.quantity,
    });
  }
  return lines;
}

async function loadAuthenticatedLines(supabase: ServerClient): Promise<CartLine[]> {
  return fetchCartLines(supabase);
}

/** Current cart with server-calculated prices. Pass the guest items when signed out. */
export async function loadCartAction(guestItems: GuestCartItem[] = []): Promise<CartSnapshot> {
  const { supabase, user } = await getUserAndClient();

  if (user) {
    const lines = await loadAuthenticatedLines(supabase);
    return { authenticated: true, lines, count: sumQuantity(lines) };
  }

  const parsed = guestItemsSchema.safeParse(guestItems);
  const lines = parsed.success ? await previewGuestCart(parsed.data) : [];
  return { authenticated: false, lines, count: sumQuantity(lines) };
}

export async function getCartCountAction(): Promise<{ authenticated: boolean; count: number }> {
  const { supabase, user } = await getUserAndClient();
  if (!user) return { authenticated: false, count: 0 };

  const { data } = await supabase.from("cart_items").select("quantity");
  return { authenticated: true, count: sumQuantity((data ?? []) as { quantity: number }[]) };
}

/**
 * Adds suits to the signed-in customer's cart. For guests it only validates and
 * answers { authenticated: false } so the browser can store the item locally.
 */
export async function addToCartAction(
  variantId: string,
  qty: number,
): Promise<ActionResult<{ authenticated: boolean }>> {
  const parsed = z.object({ variantId: uuid, qty: quantity }).safeParse({ variantId, qty });
  if (!parsed.success) return fail("Please choose a valid quantity (in suits).");

  const { supabase, user } = await getUserAndClient();
  const variant = await readVariant(user ? supabase : (createPublicClient() as unknown as ServerClient), parsed.data.variantId);
  const product = variant ? productOf(variant) : null;
  if (!variant || !product || product.status !== "published") {
    return fail("This product is no longer available.");
  }

  if (!user) {
    if (parsed.data.qty > variant.stock_suits) {
      return fail(`Only ${variant.stock_suits} suit(s) of ${variant.color_name} are in stock.`);
    }
    return { ok: true, data: { authenticated: false } };
  }

  const cartId = await ensureCart(supabase, user.id);
  if (!cartId) return fail("We couldn't open your cart. Please try again.");

  const { data: existing } = await supabase
    .from("cart_items")
    .select("quantity")
    .eq("cart_id", cartId)
    .eq("variant_id", parsed.data.variantId)
    .maybeSingle();

  const newQuantity = Number(existing?.quantity ?? 0) + parsed.data.qty;
  if (newQuantity > variant.stock_suits) {
    return fail(`Only ${variant.stock_suits} suit(s) of ${variant.color_name} are in stock.`);
  }

  const { error } = await supabase
    .from("cart_items")
    .upsert({ cart_id: cartId, variant_id: parsed.data.variantId, quantity: newQuantity }, { onConflict: "cart_id,variant_id" });
  if (error) return fail(toSafeMessage(error, "cart: add"));

  return { ok: true, message: "Added to your cart.", data: { authenticated: true } };
}

/** Sets a line's quantity (in suits). A quantity of 0 removes the line. Signed-in customers only. */
export async function setCartQuantityAction(variantId: string, qty: number): Promise<ActionResult> {
  const parsed = z
    .object({ variantId: uuid, qty: z.number().int().min(0).max(MAX_QTY) })
    .safeParse({ variantId, qty });
  if (!parsed.success) return fail("Please choose a valid quantity (in suits).");

  const { supabase, user } = await getUserAndClient();
  if (!user) return fail("Please sign in again.");

  const cartId = await ensureCart(supabase, user.id);
  if (!cartId) return fail("We couldn't open your cart. Please try again.");

  if (parsed.data.qty === 0) {
    const { error } = await supabase
      .from("cart_items")
      .delete()
      .eq("cart_id", cartId)
      .eq("variant_id", parsed.data.variantId);
    return error ? fail(toSafeMessage(error, "cart: remove")) : { ok: true };
  }

  const variant = await readVariant(supabase, parsed.data.variantId);
  if (!variant) return fail("This product is no longer available.");
  if (parsed.data.qty > variant.stock_suits) {
    return fail(`Only ${variant.stock_suits} suit(s) of ${variant.color_name} are in stock.`);
  }

  const { error } = await supabase
    .from("cart_items")
    .update({ quantity: parsed.data.qty })
    .eq("cart_id", cartId)
    .eq("variant_id", parsed.data.variantId);
  return error ? fail(toSafeMessage(error, "cart: update")) : { ok: true };
}

/** After login: moves the browser's guest cart into the customer's saved cart. */
export async function mergeGuestCartAction(items: GuestCartItem[]): Promise<ActionResult> {
  const parsed = guestItemsSchema.safeParse(items);
  if (!parsed.success) return { ok: true };
  if (parsed.data.length === 0) return { ok: true };

  const { supabase, user } = await getUserAndClient();
  if (!user) return fail("Please sign in again.");

  const cartId = await ensureCart(supabase, user.id);
  if (!cartId) return fail("We couldn't open your cart. Please try again.");

  for (const item of parsed.data) {
    const variant = await readVariant(supabase, item.variantId);
    const product = variant ? productOf(variant) : null;
    if (!variant || !product || product.status !== "published" || variant.stock_suits < 1) continue;

    const { data: existing } = await supabase
      .from("cart_items")
      .select("quantity")
      .eq("cart_id", cartId)
      .eq("variant_id", item.variantId)
      .maybeSingle();

    // Never exceed stock when merging; unavailable extras are dropped.
    const merged = Math.min(variant.stock_suits, Number(existing?.quantity ?? 0) + item.quantity);
    await supabase
      .from("cart_items")
      .upsert({ cart_id: cartId, variant_id: item.variantId, quantity: merged }, { onConflict: "cart_id,variant_id" });
  }

  return { ok: true };
}
