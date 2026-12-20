import { logger } from "@/lib/logger";
import type { createClient } from "@/lib/supabase/server";
import type { BankDetails, StoreSettings } from "@/types/database";

type ServerClient = Awaited<ReturnType<typeof createClient>>;

const DEFAULT_SETTINGS: StoreSettings = {
  store_name: "Hamza Fabrics",
  contact_email: "",
  contact_phone: "",
  whatsapp_number: "",
  contact_address: "",
  shipping_flat_rate: 0,
  free_shipping_threshold: null,
  shipping_policy: "",
  return_policy: "",
};

/** Non-sensitive store settings (contact, shipping, policies). Bank details are excluded. */
export async function getPublicStoreSettings(supabase: ServerClient): Promise<StoreSettings> {
  const { data, error } = await supabase.rpc("get_public_store_settings");
  if (error || !data) {
    if (error) logger.error(`store: failed to load settings: ${error.message}`);
    return DEFAULT_SETTINGS;
  }
  const row = data as Record<string, unknown>;
  return {
    store_name: String(row.store_name ?? DEFAULT_SETTINGS.store_name),
    contact_email: String(row.contact_email ?? ""),
    contact_phone: String(row.contact_phone ?? ""),
    whatsapp_number: String(row.whatsapp_number ?? ""),
    contact_address: String(row.contact_address ?? ""),
    shipping_flat_rate: Number(row.shipping_flat_rate ?? 0),
    free_shipping_threshold:
      row.free_shipping_threshold === null || row.free_shipping_threshold === undefined
        ? null
        : Number(row.free_shipping_threshold),
    shipping_policy: String(row.shipping_policy ?? ""),
    return_policy: String(row.return_policy ?? ""),
  };
}

/** Bank-transfer details; the database function only answers for signed-in customers. */
export async function getBankDetails(supabase: ServerClient): Promise<BankDetails | null> {
  const { data, error } = await supabase.rpc("get_bank_details");
  if (error || !data) {
    if (error) logger.error(`store: failed to load bank details: ${error.message}`);
    return null;
  }
  const row = data as Record<string, unknown>;
  return {
    bank_name: String(row.bank_name ?? ""),
    account_title: String(row.account_title ?? ""),
    account_number: String(row.account_number ?? ""),
    iban: String(row.iban ?? ""),
    instructions: String(row.instructions ?? ""),
  };
}

/** Shipping charge for a subtotal, using the admin-configured settings. */
export function calculateShipping(settings: StoreSettings, subtotal: number): number {
  if (settings.free_shipping_threshold !== null && subtotal >= settings.free_shipping_threshold) return 0;
  return settings.shipping_flat_rate;
}
