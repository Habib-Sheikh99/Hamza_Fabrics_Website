import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/features/orders/components/StatusBadge";
import { orderStatusLabels, paymentStatusLabels } from "@/features/orders/labels";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Order } from "@/types/database";
import { formatPkr } from "@/utils/money";

export const metadata: Metadata = {
  title: "Order history",
  robots: { index: false },
};

export default async function OrdersPage() {
  await requireUser("/account/orders");
  const supabase = await createClient();

  // RLS limits this to the signed-in customer's own orders.
  const { data } = await supabase
    .from("orders")
    .select("id, order_number, status, payment_status, total, created_at")
    .order("created_at", { ascending: false });
  const orders = (data ?? []) as Pick<Order, "id" | "order_number" | "status" | "payment_status" | "total" | "created_at">[];

  return (
    <div>
      <h1 className="font-serif text-4xl font-medium">Order history</h1>

      {orders.length === 0 ? (
        <div className="mt-8 rounded-sm border bg-surface px-6 py-14 text-center">
          <p className="font-serif text-2xl font-medium">No orders yet</p>
          <Button href="/products" className="mt-6">
            Browse products
          </Button>
        </div>
      ) : (
        <ul className="mt-8 divide-y border-y">
          {orders.map((order) => (
            <li key={order.id}>
              <Link
                href={`/account/orders/${order.id}`}
                className="flex flex-wrap items-center justify-between gap-4 py-5 transition-colors hover:bg-primary/30 sm:px-3"
              >
                <div>
                  <p className="font-medium">{order.order_number}</p>
                  <p className="text-sm text-foreground/60">
                    {new Date(order.created_at).toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={order.status} label={orderStatusLabels[order.status]} />
                  <StatusBadge status={order.payment_status} label={paymentStatusLabels[order.payment_status]} />
                </div>
                <p className="font-medium">{formatPkr(Number(order.total))}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
