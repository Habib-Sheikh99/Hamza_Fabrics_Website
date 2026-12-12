import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ReceiptUpload } from "@/features/account/components/AccountForms";
import { cancelOrderAction } from "@/features/account/actions";
import { StatusBadge } from "@/features/orders/components/StatusBadge";
import {
  ORDER_STATUSES,
  orderStatusLabels,
  paymentMethodLabels,
  paymentStatusLabels,
} from "@/features/orders/labels";
import { getBankDetails } from "@/features/store/services/storeService";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Order, OrderItem, OrderStatus, Payment } from "@/types/database";
import { cn } from "@/utils/cn";
import { formatPkr, suitsLabel } from "@/utils/money";

export const metadata: Metadata = {
  title: "Order details",
  robots: { index: false },
};

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ placed?: string }>;
}

const TRACK_STEPS: OrderStatus[] = ORDER_STATUSES.filter((status) => status !== "cancelled");

export default async function OrderDetailPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const { placed } = await searchParams;
  if (!z.string().uuid().safeParse(id).success) notFound();

  const { user } = await requireUser(`/account/orders/${id}`);
  const supabase = await createClient();

  // RLS: a customer can only ever read their own order, items and payments.
  const { data: orderData } = await supabase.from("orders").select("*").eq("id", id).maybeSingle();
  if (!orderData) notFound();
  const order = orderData as Order;

  const [{ data: itemsData }, { data: paymentsData }] = await Promise.all([
    supabase.from("order_items").select("*").eq("order_id", id).order("product_name"),
    supabase.from("payments").select("*").eq("order_id", id).order("created_at", { ascending: false }),
  ]);
  const items = (itemsData ?? []) as OrderItem[];
  const payment = ((paymentsData ?? []) as Payment[])[0];

  const needsReceipt =
    order.payment_method === "bank_transfer" &&
    order.status !== "cancelled" &&
    ["pending", "failed", "awaiting_verification"].includes(order.payment_status);
  const bank = needsReceipt ? await getBankDetails(supabase) : null;
  const canCancel = order.status === "pending" && ["pending", "awaiting_verification"].includes(order.payment_status);
  const currentStep = TRACK_STEPS.indexOf(order.status);

  return (
    <div className="max-w-4xl">
      {placed === "1" ? (
        <p role="status" className="mb-8 rounded-sm border border-success/40 bg-success/10 px-5 py-4 text-success">
          Thank you! Your order {order.order_number} has been placed.
          {order.payment_method === "bank_transfer"
            ? " Please transfer the total and upload your receipt below."
            : " You'll pay in cash on delivery."}
        </p>
      ) : null}

      <Link href="/account/orders" className="text-sm text-accent-dark underline-offset-4 hover:underline">
        &larr; All orders
      </Link>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="font-serif text-4xl font-medium">Order {order.order_number}</h1>
        <StatusBadge status={order.status} label={orderStatusLabels[order.status]} />
      </div>
      <p className="mt-1 text-sm text-foreground/60">
        Placed{" "}
        {new Date(order.created_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}
      </p>

      {order.status === "cancelled" ? (
        <p className="mt-8 rounded-sm border border-danger/30 bg-danger/10 px-5 py-4 text-danger">
          This order was cancelled.
        </p>
      ) : (
        <ol className="mt-8 grid grid-cols-5 gap-2 text-center text-xs sm:text-sm" aria-label="Order progress">
          {TRACK_STEPS.map((step, index) => (
            <li key={step} className="space-y-2">
              <div className={cn("h-1.5 rounded-full", index <= currentStep ? "bg-accent-dark" : "bg-foreground/15")} />
              <span className={cn(index <= currentStep ? "font-medium" : "text-foreground/50")}>
                {orderStatusLabels[step]}
              </span>
            </li>
          ))}
        </ol>
      )}

      <div className="mt-10 grid gap-8 md:grid-cols-2">
        <section className="rounded-sm border bg-surface p-6">
          <h2 className="font-serif text-2xl font-medium">Delivery</h2>
          <address className="mt-3 text-sm not-italic leading-relaxed text-foreground/80">
            {order.customer_name}
            <br />
            {order.delivery_address}
            <br />
            {order.delivery_city} {order.delivery_postal_code}
            <br />
            {order.customer_phone}
          </address>
          {order.delivery_instructions ? (
            <p className="mt-3 text-sm text-foreground/70">Note: {order.delivery_instructions}</p>
          ) : null}
        </section>

        <section className="rounded-sm border bg-surface p-6">
          <h2 className="font-serif text-2xl font-medium">Payment</h2>
          <p className="mt-3 text-sm text-foreground/80">{paymentMethodLabels[order.payment_method]}</p>
          <div className="mt-2">
            <StatusBadge status={order.payment_status} label={paymentStatusLabels[order.payment_status]} />
          </div>
          {payment?.transfer_reference ? (
            <p className="mt-3 text-sm text-foreground/70">Reference: {payment.transfer_reference}</p>
          ) : null}
          {payment?.receipt_path ? (
            <p className="mt-1 text-sm text-foreground/70">Receipt submitted. We&rsquo;ll verify it shortly.</p>
          ) : null}
        </section>
      </div>

      <section className="mt-8 rounded-sm border bg-surface p-6">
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
            <dd>{Number(order.shipping_amount) === 0 ? "Free" : formatPkr(Number(order.shipping_amount))}</dd>
          </div>
          <div className="flex justify-between border-t pt-3 text-base font-medium">
            <dt>Total</dt>
            <dd>{formatPkr(Number(order.total))}</dd>
          </div>
        </dl>
      </section>

      {needsReceipt ? (
        <section className="mt-8 rounded-sm border bg-surface p-6">
          <h2 className="font-serif text-2xl font-medium">Bank transfer</h2>
          {bank && (bank.account_number || bank.iban) ? (
            <dl className="mt-3 space-y-1 text-sm">
              {bank.bank_name ? <p>Bank: {bank.bank_name}</p> : null}
              {bank.account_title ? <p>Account title: {bank.account_title}</p> : null}
              {bank.account_number ? <p>Account number: {bank.account_number}</p> : null}
              {bank.iban ? <p>IBAN: {bank.iban}</p> : null}
              {bank.instructions ? <p className="pt-1 text-foreground/70">{bank.instructions}</p> : null}
            </dl>
          ) : (
            <p className="mt-3 text-sm text-foreground/70">Please contact us for our bank details.</p>
          )}
          <p className="mt-4 text-sm font-medium">Amount to transfer: {formatPkr(Number(order.total))}</p>
          <div className="mt-5 border-t pt-5">
            <ReceiptUpload orderId={order.id} userId={user.id} />
          </div>
        </section>
      ) : null}

      {canCancel ? (
        <form action={cancelOrderAction} className="mt-8">
          <input type="hidden" name="orderId" value={order.id} />
          <button
            type="submit"
            className="text-sm text-foreground/60 underline underline-offset-4 transition-colors hover:text-danger"
          >
            Cancel this order
          </button>
        </form>
      ) : null}
    </div>
  );
}
