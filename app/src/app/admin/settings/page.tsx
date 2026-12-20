import type { Metadata } from "next";
import { SettingsForm } from "@/features/admin/components/AdminForms";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Store settings" };

export default async function AdminSettingsPage() {
  const supabase = await createClient();
  // Admin-only table (RLS): customers and visitors can never read this row directly.
  const { data } = await supabase.from("store_settings").select("*").eq("id", 1).maybeSingle();
  const row = (data ?? {}) as Record<string, unknown>;
  const str = (key: string) => (row[key] === null || row[key] === undefined ? "" : String(row[key]));

  return (
    <div className="max-w-3xl">
      <h1 className="font-serif text-4xl font-medium">Store settings</h1>
      <div className="mt-8 rounded-sm border bg-surface p-6 sm:p-8">
        <SettingsForm
          values={{
            store_name: str("store_name"),
            contact_email: str("contact_email"),
            contact_phone: str("contact_phone"),
            whatsapp_number: str("whatsapp_number"),
            contact_address: str("contact_address"),
            bank_name: str("bank_name"),
            bank_account_title: str("bank_account_title"),
            bank_account_number: str("bank_account_number"),
            bank_iban: str("bank_iban"),
            bank_instructions: str("bank_instructions"),
            shipping_flat_rate: str("shipping_flat_rate"),
            free_shipping_threshold: str("free_shipping_threshold"),
            shipping_policy: str("shipping_policy"),
            return_policy: str("return_policy"),
          }}
        />
      </div>
    </div>
  );
}
