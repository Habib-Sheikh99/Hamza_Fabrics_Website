import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { setOrderStatusAction, setPaymentStatusAction } from "@/features/admin/actions";
import { StatusBadge } from "@/features/orders/components/StatusBadge";
import {
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  orderStatusLabels,
  paymentMethodLabels,
  paymentStatusLabels,
} from "@/features/orders/labels";
import { PAYMENT_RECEIPTS_BUCKET } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import type { Order, OrderItem, Payment } from "@/types/database";
import { formatPkr, suitsLabel } from "@/utils/money";

export const metadata: Metadata = { title: "Order details" };

interface PageProps {
  params: Promise<{ id: string }>;
}

const selectClasses =
  "rounded-sm border border-foreground/25 bg-white px-3 py-2 text-sm focus:border-accent-dark focus:outline-none";

export default async function AdminOrderPage({ params }: PageProps) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();

  const supabase = await createClient();
  const { data: orderData } = await supabase.from("orders").select("*").eq("id", id).maybeSingle();
  if (!orderData) notFound();
  const order = orderData as Order;

  const [{ data: itemsData }, { data: paymentsData }] = await Promise.all([
    supabase.from("order_items").select("*").eq("order_id", id).order("product_name"),
    supabase.from("payments").select("*").eq("order_id", id).order("created_at", { ascending: false }),
  ]);
  const items = (itemsData ?? []) as OrderItem[];
  const payment = ((paymentsData ?? []) as Payment[])[0];

  // Private receipt: a signed link that expires in 5 minutes (admins only, by storage policy).
  let receiptUrl: string | null = null;
  if (payment?.receipt_path) {
    const { data } = await supabase.storage.from(PAYMENT_RECEIPTS_BUCKET).createSignedUrl(payment.receipt_path, 300);
    receiptUrl = data?.signedUrl ?? null;
  }

  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <Link href="/admin/orders" className="text-sm text-accent-dark underline-offset-4 hover:underline">
          &larr; Orders
        </Link>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <h1 className="font-serif text-4xl font-medium">Order {order.order_number}</h1>
          <StatusBadge status={order.status} label={orderStatusLabels[order.status]} />
        </div>
        <p className="mt-1 text-sm text-foreground/60">
          {new Date(order.created_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })} &middot;{" "}
          {order.pricing_tier === "wholesale" ? "Wholesale customer" : "Retail customer"}
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-sm border bg-surface p-6">
          <h2 className="font-serif text-2xl font-medium">Order status</h2>
          <form action={setOrderStatusAction} className="mt-4 flex flex-wrap items-center gap-3">
            <input type="hidden" name="orderId" value={order.id} />
            <select name="status" defaultValue={order.status} className={selectClasses} aria-label="Order status">
              {ORDER_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {orderStatusLabels[status]}
                </option>
              ))}
            </select>
            <button type="submit" className="rounded-sm bg-accent-dark px-4 py-2 text-sm text-white transition-colors hover:bg-foreground">
              Update
            </button>
          </form>
          <p className="mt-3 text-xs text-foreground/60">
            Cancelling returns the suits to stock automatically. A cancelled order can&rsquo;t be re-opened.
          </p>
        </section>

        <section className="rounded-sm border bg-surface p-6">
          <h2 className="font-serif text-2xl font-medium">Payment</h2>
          <p className="mt-2 text-sm text-foreground/80">{paymentMethodLabels[order.payment_method]}</p>
          <div className="mt-1">
            <StatusBadge status={order.payment_status} label={paymentStatusLabels[order.payment_status]} />
          </div>
          <form action={setPaymentStatusAction} className="mt-4 flex flex-wrap items-center gap-3">
            <input type="hidden" name="orderId" value={order.id} />
            <select name="status" defaultValue={order.payment_status} className={selectClasses} aria-label="Payment status">
              {PAYMENT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {paymentStatusLabels[status]}
                </option>
              ))}
            </select>
            <button type="submit" className="rounded-sm bg-accent-dark px-4 py-2 text-sm text-white transition-colors hover:bg-foreground">
              Update
            </button>
          </form>
          {payment?.transfer_reference ? (
            <p className="mt-3 text-sm text-foreground/70">Customer reference: {payment.transfer_reference}</p>
          ) : null}
          {receiptUrl ? (
            <p className="mt-2 text-sm">
              <a href={receiptUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-accent-dark underline underline-offset-4">
                View uploaded receipt
              </a>
              <span className="text-foreground/60"> (link expires in 5 minutes)</span>
            </p>
          ) : order.payment_method === "bank_transfer" ? (
            <p className="mt-2 text-sm text-foreground/60">No receipt uploaded yet.</p>
          ) : null}
          <p className="mt-3 text-xs text-foreground/60">
            Mark a bank transfer &ldquo;Paid&rdquo; only after you&rsquo;ve confirmed the money in your account.
          </p>
        </section>
      </div>

      <section className="rounded-sm border bg-surface p-6">
        <h2 className="font-serif text-2xl font-medium">Customer and delivery</h2>
        <address className="mt-3 text-sm not-italic leading-relaxed text-foreground/80">
          {order.customer_name} &middot; {order.customer_email} &middot; {order.customer_phone}
          <br />
          {order.delivery_address}, {order.delivery_city} {order.delivery_postal_code}
        </address>
        {order.delivery_instructions ? (
          <p className="mt-2 text-sm text-foreground/70">Instructions: {order.delivery_instructions}</p>
        ) : null}
      </section>

      <section className="rounded-sm border bg-surface p-6">
        <h2 className="font-serif text-2xl font-medium">Items</h2>
        <ul className="mt-4 divide-y text-sm">
          {items.map((item) => (
            <li key={item.id} className="flex justify-between gap-4 py-3">
              <span>
                <span className="block font-medium">{item.product_name}</span>
                <span className="block text-foreground/70">
                  {item.color_name} &middot; {suitsLabel(item.quantity)} &times; {formatPkr(Number(item.unit_price))}
                </span>
              </span>
              <span className="font-medium">{formatPkr(Number(item.line_total))}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-2 border-t pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-foreground/70">Subtotal</dt>
            <dd>{formatPkr(Number(order.subtotal))}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-foreground/70">Shipping</dt>
            <dd>{formatPkr(Number(order.shipping_amount))}</dd>
          </div>
          <div className="flex justify-between border-t pt-3 text-base font-medium">
            <dt>Total</dt>
            <dd>{formatPkr(Number(order.total))}</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
