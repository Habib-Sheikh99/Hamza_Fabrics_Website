import type { Metadata } from "next";
import { AddressForm } from "@/features/account/components/AccountForms";
import { deleteAddressAction } from "@/features/account/actions";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Address } from "@/types/database";

export const metadata: Metadata = {
  title: "Saved addresses",
  robots: { index: false },
};

export default async function AddressesPage() {
  await requireUser("/account/addresses");
  const supabase = await createClient();

  // RLS limits this to the signed-in customer's own addresses.
  const { data } = await supabase.from("addresses").select("*").order("created_at", { ascending: false });
  const addresses = (data ?? []) as Address[];

  return (
    <div className="grid gap-12 lg:grid-cols-2">
      <div>
        <h1 className="font-serif text-4xl font-medium">Saved addresses</h1>
        {addresses.length === 0 ? (
          <p className="mt-6 text-foreground/70">You haven&rsquo;t saved an address yet.</p>
        ) : (
          <ul className="mt-8 space-y-4">
            {addresses.map((address) => (
              <li key={address.id} className="rounded-sm border bg-surface p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-medium">{address.label}</p>
                    <address className="mt-1 text-sm not-italic leading-relaxed text-foreground/75">
                      {address.recipient_name}
                      <br />
                      {address.address_line}
                      <br />
                      {address.city} {address.postal_code}
                      <br />
                      {address.phone}
                    </address>
                  </div>
                  <form action={deleteAddressAction}>
                    <input type="hidden" name="id" value={address.id} />
                    <button
                      type="submit"
                      className="text-sm text-foreground/60 underline-offset-4 hover:text-danger hover:underline"
                    >
                      Delete
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-sm border bg-surface p-6 sm:p-8">
        <h2 className="mb-5 font-serif text-2xl font-medium">Add an address</h2>
        <AddressForm />
      </div>
    </div>
  );
}
