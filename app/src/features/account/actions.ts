"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fieldErrorsFrom, phoneSchema } from "@/features/auth/schemas";
import { fail, toSafeMessage, type ActionResult } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

async function getUserAndClient() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
}

const addressSchema = z.object({
  label: z.string().trim().min(1, "Give this address a short label.").max(40),
  recipientName: z.string().trim().min(2, "Enter the recipient's name.").max(120),
  phone: phoneSchema,
  addressLine: z.string().trim().min(5, "Enter the full address.").max(300),
  city: z.string().trim().min(2, "Enter the city.").max(80),
  postalCode: z.string().trim().max(20).optional().default(""),
});

export async function addAddressAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = addressSchema.safeParse({
    label: text(formData, "label"),
    recipientName: text(formData, "recipientName"),
    phone: text(formData, "phone"),
    addressLine: text(formData, "addressLine"),
    city: text(formData, "city"),
    postalCode: text(formData, "postalCode"),
  });
  if (!parsed.success) return fail("Please correct the highlighted fields.", fieldErrorsFrom(parsed.error));

  const { supabase, user } = await getUserAndClient();
  if (!user) return fail("Please sign in again.");

  // user_id is forced to the caller; RLS rejects any other value.
  const { error } = await supabase.from("addresses").insert({
    user_id: user.id,
    label: parsed.data.label,
    recipient_name: parsed.data.recipientName,
    phone: parsed.data.phone,
    address_line: parsed.data.addressLine,
    city: parsed.data.city,
    postal_code: parsed.data.postalCode,
  });
  if (error) return fail(toSafeMessage(error, "address: insert"));

  revalidatePath("/account/addresses");
  return { ok: true, message: "Address saved." };
}

export async function deleteAddressAction(formData: FormData): Promise<void> {
  const id = z.string().uuid().safeParse(text(formData, "id"));
  if (!id.success) return;

  const { supabase, user } = await getUserAndClient();
  if (!user) return;

  await supabase.from("addresses").delete().eq("id", id.data).eq("user_id", user.id);
  revalidatePath("/account/addresses");
}

const wholesaleSchema = z.object({
  businessName: z.string().trim().min(2, "Enter your business name.").max(160),
  businessCity: z.string().trim().max(80).optional().default(""),
  businessPhone: z.string().trim().max(30).optional().default(""),
  taxNumber: z.string().trim().max(40).optional().default(""),
  message: z.string().trim().max(1000, "Keep your message under 1000 characters.").optional().default(""),
});

export async function applyWholesaleAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = wholesaleSchema.safeParse({
    businessName: text(formData, "businessName"),
    businessCity: text(formData, "businessCity"),
    businessPhone: text(formData, "businessPhone"),
    taxNumber: text(formData, "taxNumber"),
    message: text(formData, "message"),
  });
  if (!parsed.success) return fail("Please correct the highlighted fields.", fieldErrorsFrom(parsed.error));

  const { supabase, user } = await getUserAndClient();
  if (!user) return fail("Please sign in again.");

  // RLS only allows this for accounts that are not already pending/approved; status is set by the database.
  const { error } = await supabase.from("wholesale_applications").insert({
    user_id: user.id,
    business_name: parsed.data.businessName,
    business_city: parsed.data.businessCity,
    business_phone: parsed.data.businessPhone,
    tax_number: parsed.data.taxNumber,
    message: parsed.data.message,
  });
  if (error) {
    return fail(
      error.code === "23505" || error.code === "42501"
        ? "You already have a wholesale application in progress or approved."
        : toSafeMessage(error, "wholesale: apply"),
    );
  }

  revalidatePath("/account");
  return { ok: true, message: "Application submitted. We'll review it and get back to you." };
}

export async function cancelOrderAction(formData: FormData): Promise<void> {
  const id = z.string().uuid().safeParse(text(formData, "orderId"));
  if (!id.success) return;

  const { supabase } = await getUserAndClient();
  // The database function re-checks ownership and that the order is still cancellable.
  await supabase.rpc("customer_cancel_order", { p_order_id: id.data });
  revalidatePath(`/account/orders/${id.data}`);
  revalidatePath("/account/orders");
}

const receiptSchema = z.object({
  orderId: z.string().uuid(),
  path: z.string().min(3).max(300),
  reference: z.string().trim().max(120).optional().default(""),
});

/** Records an already-uploaded receipt. The file itself is uploaded by the browser to the private bucket. */
export async function submitReceiptAction(input: {
  orderId: string;
  path: string;
  reference: string;
}): Promise<ActionResult> {
  const parsed = receiptSchema.safeParse(input);
  if (!parsed.success) return fail("Invalid receipt details.");

  const { supabase, user } = await getUserAndClient();
  if (!user) return fail("Please sign in again.");

  const { error } = await supabase.rpc("submit_payment_receipt", {
    p_order_id: parsed.data.orderId,
    p_receipt_path: parsed.data.path,
    p_reference: parsed.data.reference,
  });
  if (error) return fail(toSafeMessage(error, "receipt: submit"));

  revalidatePath(`/account/orders/${parsed.data.orderId}`);
  return { ok: true, message: "Receipt submitted. We'll verify your payment shortly." };
}
