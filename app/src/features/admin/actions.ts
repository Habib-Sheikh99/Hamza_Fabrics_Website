"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { fieldErrorsFrom } from "@/features/auth/schemas";
import { requireAdmin } from "@/lib/auth";
import { fail, toSafeMessage, type ActionResult } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import { slugify } from "@/utils/slugify";

/**
 * Every admin action starts with requireAdmin() (server-side role check) and then runs
 * with the admin's own session, so Row Level Security and the SECURITY DEFINER
 * functions check admin rights AGAIN in the database. Hiding a link is never the protection.
 */
async function adminContext() {
  await requireAdmin();
  return createClient();
}

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

const uuid = z.string().uuid();

/** "" -> undefined, otherwise a number. */
const optionalNumber = (max: number) =>
  z.preprocess(
    (value) => (value === "" || value === null || value === undefined ? undefined : Number(value)),
    z.number({ message: "Enter a valid number." }).min(0, "Must be 0 or more.").max(max).optional(),
  );

function refreshCatalog() {
  revalidatePath("/admin/products");
  revalidatePath("/products");
  revalidatePath("/");
}

// ----------------------------------------------------------------- products --

const productSchema = z.object({
  id: uuid.optional(),
  name: z.string().trim().min(1, "Enter a product name.").max(160),
  slug: z.string().trim().max(80).optional().default(""),
  sku: z.string().trim().max(60).optional().default(""),
  description: z.string().trim().max(5000).optional().default(""),
  categoryId: z.union([uuid, z.literal("")]).optional().default(""),
  gender: z.enum(["men", "women", "unisex"]),
  fabricType: z.string().trim().max(80).optional().default(""),
  specifications: z.string().max(4000).optional().default(""),
  retailPrice: optionalNumber(100_000_000),
  wholesalePrice: optionalNumber(100_000_000),
  minWholesaleQty: optionalNumber(100_000),
  status: z.enum(["draft", "published", "archived"]),
  featured: z.boolean(),
});

function parseSpecifications(value: string): { label: string; value: string }[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 30)
    .map((line) => {
      const index = line.indexOf(":");
      return index > 0
        ? { label: line.slice(0, index).trim(), value: line.slice(index + 1).trim() }
        : { label: line, value: "" };
    });
}

export async function saveProductAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = productSchema.safeParse({
    id: text(formData, "id") || undefined,
    name: text(formData, "name"),
    slug: text(formData, "slug"),
    sku: text(formData, "sku"),
    description: text(formData, "description"),
    categoryId: text(formData, "categoryId"),
    gender: text(formData, "gender"),
    fabricType: text(formData, "fabricType"),
    specifications: text(formData, "specifications"),
    retailPrice: text(formData, "retailPrice"),
    wholesalePrice: text(formData, "wholesalePrice"),
    minWholesaleQty: text(formData, "minWholesaleQty"),
    status: text(formData, "status"),
    featured: formData.get("featured") === "on",
  });
  if (!parsed.success) return fail("Please correct the highlighted fields.", fieldErrorsFrom(parsed.error));

  const input = parsed.data;
  if (input.status === "published" && input.retailPrice === undefined) {
    return fail("Set a retail price per suit before publishing.", { retailPrice: "Required to publish." });
  }
  if (input.wholesalePrice !== undefined && input.retailPrice !== undefined && input.wholesalePrice > input.retailPrice) {
    return fail("The wholesale price should not be higher than the retail price.", {
      wholesalePrice: "Must not exceed the retail price.",
    });
  }

  const supabase = await adminContext();
  const slug = slugify(input.slug || input.name);
  if (!slug) return fail("Enter a valid product name or slug.", { slug: "Use letters and numbers." });

  const row = {
    name: input.name,
    slug,
    sku: input.sku || null,
    description: input.description,
    category_id: input.categoryId || null,
    gender: input.gender,
    fabric_type: input.fabricType,
    specifications: parseSpecifications(input.specifications),
    retail_price: input.retailPrice ?? null,
    status: input.status,
    featured: input.featured,
  };

  let productId = input.id;
  if (productId) {
    const { error } = await supabase.from("products").update(row).eq("id", productId);
    if (error) return fail(productError(error));
  } else {
    const { data, error } = await supabase.from("products").insert(row).select("id").single();
    if (error || !data) return fail(productError(error));
    productId = data.id as string;
  }

  // Wholesale terms (per suit). An empty wholesale price removes them.
  if (input.wholesalePrice !== undefined) {
    const { error } = await supabase.from("product_wholesale_terms").upsert({
      product_id: productId,
      wholesale_price: input.wholesalePrice,
      min_wholesale_qty: Math.max(1, Math.floor(input.minWholesaleQty ?? 1)),
    });
    if (error) return fail(toSafeMessage(error, "admin: wholesale terms"));
  } else {
    await supabase.from("product_wholesale_terms").delete().eq("product_id", productId);
  }

  // Collections: replace the set.
  const collectionIds = formData
    .getAll("collectionIds")
    .filter((value): value is string => typeof value === "string" && uuid.safeParse(value).success);
  await supabase.from("product_collections").delete().eq("product_id", productId);
  if (collectionIds.length > 0) {
    const { error } = await supabase
      .from("product_collections")
      .insert(collectionIds.map((collection_id) => ({ product_id: productId, collection_id })));
    if (error) return fail(toSafeMessage(error, "admin: collections"));
  }

  refreshCatalog();
  revalidatePath(`/products/${slug}`);
  if (!input.id) redirect(`/admin/products/${productId}?created=1`);
  return { ok: true, message: "Product saved." };
}

function productError(error: { code?: string; message?: string } | null): string {
  if (error?.code === "23505") return "Another product already uses that slug or SKU.";
  if (error?.code === "23514") return "A product needs a retail price before it can be published.";
  return toSafeMessage(error, "admin: save product");
}

export async function setProductStatusAction(formData: FormData): Promise<void> {
  const id = uuid.safeParse(text(formData, "id"));
  const status = z.enum(["draft", "published", "archived"]).safeParse(text(formData, "status"));
  if (!id.success || !status.success) return;

  const supabase = await adminContext();
  await supabase.from("products").update({ status: status.data }).eq("id", id.data);
  refreshCatalog();
}

export async function deleteProductAction(formData: FormData): Promise<void> {
  const id = uuid.safeParse(text(formData, "id"));
  if (!id.success) return;

  const supabase = await adminContext();
  // Past orders keep their own snapshot of name/colour/price, so deleting is safe.
  await supabase.from("products").delete().eq("id", id.data);
  refreshCatalog();
  redirect("/admin/products");
}

// ----------------------------------------------------------------- variants --

const variantSchema = z.object({
  id: uuid.optional(),
  productId: uuid,
  colorName: z.string().trim().min(1, "Enter a colour name.").max(60),
  colorHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Use a hex colour like #1F1F1F."),
  stock: z.coerce.number({ message: "Enter stock in suits." }).int("Whole suits only.").min(0).max(10_000_000),
  lowStock: z.coerce.number().int().min(0).max(1_000_000).default(10),
});

export async function saveVariantAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = variantSchema.safeParse({
    id: text(formData, "id") || undefined,
    productId: text(formData, "productId"),
    colorName: text(formData, "colorName"),
    colorHex: text(formData, "colorHex"),
    stock: text(formData, "stock"),
    lowStock: text(formData, "lowStock") || 10,
  });
  if (!parsed.success) return fail("Please correct the highlighted fields.", fieldErrorsFrom(parsed.error));

  const supabase = await adminContext();
  const row = {
    product_id: parsed.data.productId,
    color_name: parsed.data.colorName,
    color_hex: parsed.data.colorHex.toUpperCase(),
    stock_suits: parsed.data.stock,
    low_stock_threshold: parsed.data.lowStock,
  };

  const { error } = parsed.data.id
    ? await supabase.from("product_variants").update(row).eq("id", parsed.data.id)
    : await supabase.from("product_variants").insert(row);

  if (error) {
    return fail(error.code === "23505" ? "This product already has that colour." : toSafeMessage(error, "admin: variant"));
  }

  refreshCatalog();
  revalidatePath(`/admin/products/${parsed.data.productId}`);
  return { ok: true, message: "Colour saved." };
}

export async function deleteVariantAction(formData: FormData): Promise<void> {
  const id = uuid.safeParse(text(formData, "id"));
  const productId = uuid.safeParse(text(formData, "productId"));
  if (!id.success || !productId.success) return;

  const supabase = await adminContext();
  await supabase.from("product_variants").delete().eq("id", id.data);
  refreshCatalog();
  revalidatePath(`/admin/products/${productId.data}`);
}

// ------------------------------------------------------------------- images --

const imageSchema = z.object({
  productId: uuid,
  variantId: z.union([uuid, z.literal("")]).optional().default(""),
  path: z
    .string()
    .min(3)
    .max(300)
    .refine((value) => !value.includes("..") && !value.startsWith("/"), "Invalid path."),
  alt: z.string().trim().max(160).optional().default(""),
});

/** Registers an image the browser already uploaded to the public product-images bucket. */
export async function addProductImageAction(input: {
  productId: string;
  variantId: string;
  path: string;
  alt: string;
}): Promise<ActionResult> {
  const parsed = imageSchema.safeParse(input);
  if (!parsed.success) return fail("Invalid image details.");

  const supabase = await adminContext();
  const { count } = await supabase
    .from("product_images")
    .select("id", { count: "exact", head: true })
    .eq("product_id", parsed.data.productId);

  const { error } = await supabase.from("product_images").insert({
    product_id: parsed.data.productId,
    variant_id: parsed.data.variantId || null,
    path: parsed.data.path,
    alt: parsed.data.alt,
    sort_order: count ?? 0,
  });
  if (error) return fail(toSafeMessage(error, "admin: add image"));

  refreshCatalog();
  revalidatePath(`/admin/products/${parsed.data.productId}`);
  return { ok: true, message: "Image added." };
}

export async function deleteProductImageAction(formData: FormData): Promise<void> {
  const id = uuid.safeParse(text(formData, "id"));
  const productId = uuid.safeParse(text(formData, "productId"));
  if (!id.success || !productId.success) return;

  const supabase = await adminContext();
  const { data } = await supabase.from("product_images").select("path").eq("id", id.data).maybeSingle();
  await supabase.from("product_images").delete().eq("id", id.data);

  // Remove the stored file too (site-relative placeholder paths are not in the bucket).
  const path = data?.path as string | undefined;
  if (path && !path.startsWith("/") && !path.startsWith("http")) {
    await supabase.storage.from("product-images").remove([path]);
  }

  refreshCatalog();
  revalidatePath(`/admin/products/${productId.data}`);
}

// -------------------------------------------------- categories / collections --

const taxonomySchema = z.object({
  kind: z.enum(["categories", "collections"]),
  id: uuid.optional(),
  name: z.string().trim().min(1, "Enter a name.").max(80),
  slug: z.string().trim().max(80).optional().default(""),
  description: z.string().trim().max(500).optional().default(""),
});

export async function saveTaxonomyAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = taxonomySchema.safeParse({
    kind: text(formData, "kind"),
    id: text(formData, "id") || undefined,
    name: text(formData, "name"),
    slug: text(formData, "slug"),
    description: text(formData, "description"),
  });
  if (!parsed.success) return fail("Please correct the highlighted fields.", fieldErrorsFrom(parsed.error));

  const slug = slugify(parsed.data.slug || parsed.data.name);
  if (!slug) return fail("Enter a valid name.", { name: "Use letters and numbers." });

  const supabase = await adminContext();
  const row = { name: parsed.data.name, slug, description: parsed.data.description };
  const { error } = parsed.data.id
    ? await supabase.from(parsed.data.kind).update(row).eq("id", parsed.data.id)
    : await supabase.from(parsed.data.kind).insert(row);

  if (error) return fail(error.code === "23505" ? "That name/slug is already used." : toSafeMessage(error, "admin: taxonomy"));

  revalidatePath("/admin/categories");
  refreshCatalog();
  return { ok: true, message: "Saved." };
}

export async function deleteTaxonomyAction(formData: FormData): Promise<void> {
  const kind = z.enum(["categories", "collections"]).safeParse(text(formData, "kind"));
  const id = uuid.safeParse(text(formData, "id"));
  if (!kind.success || !id.success) return;

  const supabase = await adminContext();
  await supabase.from(kind.data).delete().eq("id", id.data);
  revalidatePath("/admin/categories");
  refreshCatalog();
}

// ------------------------------------------------------------------- orders --

export async function setOrderStatusAction(formData: FormData): Promise<void> {
  const id = uuid.safeParse(text(formData, "orderId"));
  const status = z
    .enum(["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"])
    .safeParse(text(formData, "status"));
  if (!id.success || !status.success) return;

  const supabase = await adminContext();
  await supabase.rpc("admin_set_order_status", { p_order_id: id.data, p_status: status.data });
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${id.data}`);
}

export async function setPaymentStatusAction(formData: FormData): Promise<void> {
  const id = uuid.safeParse(text(formData, "orderId"));
  const status = z
    .enum(["pending", "awaiting_verification", "paid", "failed", "refunded", "cancelled"])
    .safeParse(text(formData, "status"));
  if (!id.success || !status.success) return;

  const supabase = await adminContext();
  await supabase.rpc("admin_set_payment_status", { p_order_id: id.data, p_status: status.data });
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${id.data}`);
}

// ---------------------------------------------------------------- customers --

export async function reviewWholesaleAction(formData: FormData): Promise<void> {
  const id = uuid.safeParse(text(formData, "applicationId"));
  if (!id.success) return;

  const supabase = await adminContext();
  await supabase.rpc("admin_review_wholesale", {
    p_application_id: id.data,
    p_approve: text(formData, "decision") === "approve",
  });
  revalidatePath("/admin/customers");
  revalidatePath("/admin");
}

export async function setCustomerActiveAction(formData: FormData): Promise<void> {
  const id = uuid.safeParse(text(formData, "userId"));
  if (!id.success) return;

  const supabase = await adminContext();
  await supabase.rpc("admin_set_customer_active", {
    p_user_id: id.data,
    p_active: text(formData, "active") === "true",
  });
  revalidatePath("/admin/customers");
}

// ----------------------------------------------------------------- settings --

const settingsSchema = z.object({
  storeName: z.string().trim().min(1, "Enter the store name.").max(120),
  contactEmail: z.string().trim().max(200).optional().default(""),
  contactPhone: z.string().trim().max(40).optional().default(""),
  whatsappNumber: z.string().trim().regex(/^\d{0,20}$/, "Digits only, with country code.").optional().default(""),
  contactAddress: z.string().trim().max(300).optional().default(""),
  bankName: z.string().trim().max(120).optional().default(""),
  bankAccountTitle: z.string().trim().max(120).optional().default(""),
  bankAccountNumber: z.string().trim().max(60).optional().default(""),
  bankIban: z.string().trim().max(60).optional().default(""),
  bankInstructions: z.string().trim().max(500).optional().default(""),
  shippingFlatRate: optionalNumber(1_000_000),
  freeShippingThreshold: optionalNumber(1_000_000_000),
  shippingPolicy: z.string().trim().max(3000).optional().default(""),
  returnPolicy: z.string().trim().max(3000).optional().default(""),
});

export async function saveSettingsAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = settingsSchema.safeParse({
    storeName: text(formData, "storeName"),
    contactEmail: text(formData, "contactEmail"),
    contactPhone: text(formData, "contactPhone"),
    whatsappNumber: text(formData, "whatsappNumber"),
    contactAddress: text(formData, "contactAddress"),
    bankName: text(formData, "bankName"),
    bankAccountTitle: text(formData, "bankAccountTitle"),
    bankAccountNumber: text(formData, "bankAccountNumber"),
    bankIban: text(formData, "bankIban"),
    bankInstructions: text(formData, "bankInstructions"),
    shippingFlatRate: text(formData, "shippingFlatRate"),
    freeShippingThreshold: text(formData, "freeShippingThreshold"),
    shippingPolicy: text(formData, "shippingPolicy"),
    returnPolicy: text(formData, "returnPolicy"),
  });
  if (!parsed.success) return fail("Please correct the highlighted fields.", fieldErrorsFrom(parsed.error));

  const supabase = await adminContext();
  const input = parsed.data;
  const { error } = await supabase
    .from("store_settings")
    .update({
      store_name: input.storeName,
      contact_email: input.contactEmail,
      contact_phone: input.contactPhone,
      whatsapp_number: input.whatsappNumber,
      contact_address: input.contactAddress,
      bank_name: input.bankName,
      bank_account_title: input.bankAccountTitle,
      bank_account_number: input.bankAccountNumber,
      bank_iban: input.bankIban,
      bank_instructions: input.bankInstructions,
      shipping_flat_rate: input.shippingFlatRate ?? 0,
      free_shipping_threshold: input.freeShippingThreshold ?? null,
      shipping_policy: input.shippingPolicy,
      return_policy: input.returnPolicy,
    })
    .eq("id", 1);
  if (error) return fail(toSafeMessage(error, "admin: settings"));

  revalidatePath("/admin/settings");
  return { ok: true, message: "Settings saved." };
}
