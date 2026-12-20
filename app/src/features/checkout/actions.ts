"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { fieldErrorsFrom, phoneSchema } from "@/features/auth/schemas";
import { fail, toSafeMessage, type ActionResult } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";

const checkoutSchema = z.object({
  customerName: z.string().trim().min(2, "Enter your full name.").max(120),
  email: z.string().trim().email("Enter a valid email address.").max(200),
  phone: phoneSchema,
  address: z.string().trim().min(5, "Enter your full delivery address.").max(300),
  city: z.string().trim().min(2, "Enter your city.").max(80),
  postalCode: z.string().trim().max(20, "Postal code is too long.").optional().default(""),
  instructions: z.string().trim().max(500, "Keep delivery instructions under 500 characters.").optional().default(""),
  paymentMethod: z.enum(["cod", "bank_transfer"], { message: "Choose a payment method." }),
  idempotencyKey: z.string().min(8).max(100),
});

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

/**
 * Places an order. The browser sends ONLY delivery details and a payment method.
 * Items come from the customer's saved cart and every price, the shipping charge,
 * wholesale eligibility and stock are decided inside the create_order() database
 * function. A repeated submission with the same idempotency key returns the original
 * order instead of creating a second one.
 */
export async function placeOrderAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = checkoutSchema.safeParse({
    customerName: text(formData, "customerName"),
    email: text(formData, "email"),
    phone: text(formData, "phone"),
    address: text(formData, "address"),
    city: text(formData, "city"),
    postalCode: text(formData, "postalCode"),
    instructions: text(formData, "instructions"),
    paymentMethod: text(formData, "paymentMethod"),
    idempotencyKey: text(formData, "idempotencyKey"),
  });
  if (!parsed.success) return fail("Please correct the highlighted fields.", fieldErrorsFrom(parsed.error));

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/checkout");

  const { data: cartItems, error: cartError } = await supabase
    .from("cart_items")
    .select("variant_id, quantity");
  if (cartError) return fail(toSafeMessage(cartError, "checkout: read cart"));
  if (!cartItems || cartItems.length === 0) return fail("Your cart is empty.");

  const items = (cartItems as { variant_id: string; quantity: number }[]).map((item) => ({
    variant_id: item.variant_id,
    quantity: item.quantity,
  }));

  const input = parsed.data;
  const { data: orderId, error } = await supabase.rpc("create_order", {
    p_items: items,
    p_customer_name: input.customerName,
    p_customer_email: input.email,
    p_customer_phone: input.phone,
    p_address: input.address,
    p_city: input.city,
    p_postal_code: input.postalCode,
    p_instructions: input.instructions,
    p_payment_method: input.paymentMethod,
    p_idempotency_key: input.idempotencyKey,
  });

  if (error) {
    // Two identical submissions racing: the unique key makes the loser fail; show the winner's order.
    if (error.code === "23505") {
      const { data: existing } = await supabase
        .from("orders")
        .select("id")
        .eq("idempotency_key", input.idempotencyKey)
        .maybeSingle();
      if (existing?.id) redirect(`/account/orders/${existing.id as string}?placed=1`);
    }
    return fail(toSafeMessage(error, "checkout: create_order"));
  }

  redirect(`/account/orders/${orderId as string}?placed=1`);
}
