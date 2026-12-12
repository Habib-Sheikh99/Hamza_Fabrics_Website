import type { Metadata } from "next";
import { reviewWholesaleAction, setCustomerActiveAction } from "@/features/admin/actions";
import { StatusBadge } from "@/features/orders/components/StatusBadge";
import { createClient } from "@/lib/supabase/server";
import type { WholesaleApplication } from "@/types/database";

export const metadata: Metadata = { title: "Customers & wholesale" };

interface CustomerRow {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  role: "customer" | "admin";
  wholesale_status: "none" | "pending" | "approved" | "rejected";
  is_active: boolean;
  created_at: string;
  order_count: number;
}

export default async function AdminCustomersPage() {
  const supabase = await createClient();
  const [{ data: customerData }, { data: applicationData }] = await Promise.all([
    supabase.rpc("admin_list_customers"),
    supabase
      .from("wholesale_applications")
      .select("*")
      .eq("status", "pending")
      .order("created_at", { ascending: true }),
  ]);
  const customers = (customerData ?? []) as CustomerRow[];
  const applications = (applicationData ?? []) as WholesaleApplication[];
  const nameById = new Map(customers.map((customer) => [customer.id, customer]));

  return (
    <div className="space-y-12">
      <section>
        <h1 className="font-serif text-4xl font-medium">Wholesale applications</h1>
        {applications.length === 0 ? (
          <p className="mt-6 rounded-sm border bg-surface p-6 text-sm text-foreground/70">No applications waiting.</p>
        ) : (
          <ul className="mt-6 space-y-4">
            {applications.map((application) => {
              const customer = nameById.get(application.user_id);
              return (
                <li key={application.id} className="rounded-sm border bg-surface p-5">
                  <p className="font-medium">{application.business_name}</p>
                  <p className="text-sm text-foreground/70">
                    {customer ? `${customer.full_name} · ${customer.email} · ${customer.phone}` : "Unknown customer"}
                  </p>
                  <p className="mt-1 text-sm text-foreground/70">
                    {[application.business_city, application.business_phone, application.tax_number && `NTN ${application.tax_number}`]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  {application.message ? <p className="mt-2 text-sm">{application.message}</p> : null}
                  <form action={reviewWholesaleAction} className="mt-4 flex gap-3">
                    <input type="hidden" name="applicationId" value={application.id} />
                    <button
                      type="submit"
                      name="decision"
                      value="approve"
                      className="rounded-sm bg-accent-dark px-4 py-2 text-sm text-white transition-colors hover:bg-foreground"
                    >
                      Approve
                    </button>
                    <button
                      type="submit"
                      name="decision"
                      value="reject"
                      className="rounded-sm border border-danger px-4 py-2 text-sm text-danger transition-colors hover:bg-danger hover:text-white"
                    >
                      Reject
                    </button>
                  </form>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section>
        <h2 className="font-serif text-3xl font-medium">All customers</h2>
        <div className="mt-6 overflow-x-auto rounded-sm border">
          <table className="w-full min-w-[44rem] text-left text-sm">
            <thead className="bg-ink text-white">
              <tr>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Wholesale</th>
                <th className="px-4 py-3 font-medium">Orders</th>
                <th className="px-4 py-3 font-medium">Account</th>
              </tr>
            </thead>
            <tbody className="divide-y bg-surface">
              {customers.map((customer) => (
                <tr key={customer.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium">
                      {customer.full_name || "(no name)"}
                      {customer.role === "admin" ? <span className="ml-2 text-xs text-accent-dark">Admin</span> : null}
                    </p>
                    <p className="text-xs text-foreground/60">
                      {customer.email} &middot; {customer.phone}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      status={customer.wholesale_status === "approved" ? "paid" : customer.wholesale_status === "pending" ? "pending" : customer.wholesale_status === "rejected" ? "failed" : "refunded"}
                      label={customer.wholesale_status === "none" ? "Retail" : customer.wholesale_status[0].toUpperCase() + customer.wholesale_status.slice(1)}
                    />
                  </td>
                  <td className="px-4 py-3">{customer.order_count}</td>
                  <td className="px-4 py-3">
                    {customer.role === "admin" ? (
                      <span className="text-foreground/50">&mdash;</span>
                    ) : (
                      <form action={setCustomerActiveAction}>
                        <input type="hidden" name="userId" value={customer.id} />
                        <input type="hidden" name="active" value={customer.is_active ? "false" : "true"} />
                        <button type="submit" className="text-accent-dark underline-offset-4 hover:underline">
                          {customer.is_active ? "Deactivate" : "Reactivate"}
                        </button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
