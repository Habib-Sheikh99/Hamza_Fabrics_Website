import type { Metadata } from "next";
import Link from "next/link";
import { StatusBadge } from "@/features/orders/components/StatusBadge";
import {
  ORDER_STATUSES,
  orderStatusLabels,
  paymentMethodLabels,
  paymentStatusLabels,
} from "@/features/orders/labels";
import { createClient } from "@/lib/supabase/server";
import type { Order, OrderStatus } from "@/types/database";
import { cn } from "@/utils/cn";
import { formatPkr } from "@/utils/money";

export const metadata: Metadata = { title: "Orders" };

interface PageProps {
  searchParams: Promise<{ status?: string }>;
}

export default async function AdminOrdersPage({ searchParams }: PageProps) {
  const { status } = await searchParams;
  const filter = ORDER_STATUSES.includes(status as OrderStatus) ? (status as OrderStatus) : null;

  const supabase = await createClient();
  let query = supabase
    .from("orders")
    .select("id, order_number, customer_name, status, payment_method, payment_status, total, created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  if (filter) query = query.eq("status", filter);

  const { data } = await query;
  const orders = (data ?? []) as Pick<
    Order,
    "id" | "order_number" | "customer_name" | "status" | "payment_method" | "payment_status" | "total" | "created_at"
  >[];

  return (
    <div>
      <h1 className="font-serif text-4xl font-medium">Orders</h1>

      <nav aria-label="Filter by status" className="mt-6 flex flex-wrap gap-2 text-sm">
        {[{ value: null, label: "All" }, ...ORDER_STATUSES.map((value) => ({ value, label: orderStatusLabels[value] }))].map(
          (option) => (
            <Link
              key={option.label}
              href={option.value ? `/admin/orders?status=${option.value}` : "/admin/orders"}
              className={cn(
                "rounded-full border px-3 py-1 transition-colors",
                filter === option.value ? "border-ink bg-ink text-white" : "hover:border-foreground/50",
              )}
            >
              {option.label}
            </Link>
          ),
        )}
      </nav>

      {orders.length === 0 ? (
        <p className="mt-8 rounded-sm border bg-surface p-8 text-center text-foreground/70">No orders found.</p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-sm border">
          <table className="w-full min-w-[44rem] text-left text-sm">
            <thead className="bg-ink text-white">
              <tr>
                <th className="px-4 py-3 font-medium">Order</th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Payment</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y bg-surface">
              {orders.map((order) => (
                <tr key={order.id}>
                  <td className="px-4 py-3">
                    <Link href={`/admin/orders/${order.id}`} className="font-medium underline-offset-4 hover:underline">
                      {order.order_number}
                    </Link>
                    <p className="text-xs text-foreground/60">{new Date(order.created_at).toLocaleDateString("en-GB")}</p>
                  </td>
                  <td className="px-4 py-3">{order.customer_name}</td>
                  <td className="px-4 py-3">
                    <p className="text-xs text-foreground/60">{paymentMethodLabels[order.payment_method]}</p>
                    <StatusBadge status={order.payment_status} label={paymentStatusLabels[order.payment_status]} />
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={order.status} label={orderStatusLabels[order.status]} />
                  </td>
                  <td className="px-4 py-3 text-right font-medium">{formatPkr(Number(order.total))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
