"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import type { CartLine } from "@/types/database";
import { cn } from "@/utils/cn";
import { formatPerSuit, formatPkr, suitsLabel } from "@/utils/money";
import { loadCartAction, setCartQuantityAction, type CartSnapshot } from "../actions";
import { notifyCartChanged, readGuestCart, setGuestQuantity } from "../guestCart";
import { syncGuestCart } from "../cartSync";

/** Wholesale minimums are per product, summed over its colours. */
function wholesaleShortfalls(lines: CartLine[]): Map<string, { name: string; min: number; have: number }> {
  const totals = new Map<string, { name: string; min: number; have: number }>();
  for (const line of lines) {
    if (line.tier !== "wholesale" || !line.min_wholesale_qty) continue;
    const entry = totals.get(line.product_id) ?? { name: line.product_name, min: line.min_wholesale_qty, have: 0 };
    entry.have += line.quantity;
    totals.set(line.product_id, entry);
  }
  for (const [id, entry] of totals) {
    if (entry.have >= entry.min) totals.delete(id);
  }
  return totals;
}

export function CartView() {
  const [snapshot, setSnapshot] = useState<CartSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const reload = useCallback(async () => {
    try {
      setSnapshot(await loadCartAction(readGuestCart()));
    } catch {
      setError("We couldn't load your cart. Please refresh the page.");
    }
  }, []);

  useEffect(() => {
    void (async () => {
      await syncGuestCart();
      await reload();
    })();
  }, [reload]);

  function updateQuantity(line: CartLine, quantity: number) {
    setError(null);
    startTransition(async () => {
      if (snapshot?.authenticated) {
        const result = await setCartQuantityAction(line.variant_id, quantity);
        if (!result.ok) setError(result.message ?? "Couldn't update your cart.");
      } else {
        setGuestQuantity(line.variant_id, quantity);
      }
      notifyCartChanged();
      await reload();
    });
  }

  if (!snapshot) {
    return (
      <p className="py-16 text-center text-foreground/70" role="status">
        {error ?? "Loading your cart…"}
      </p>
    );
  }

  if (snapshot.lines.length === 0) {
    return (
      <div className="rounded-sm border bg-surface px-6 py-16 text-center">
        <p className="font-serif text-3xl font-medium">Your cart is empty</p>
        <p className="mt-3 text-foreground/70">Browse our fabrics and add suits to get started.</p>
        <Button href="/products" className="mt-6">
          Browse products
        </Button>
      </div>
    );
  }

  const subtotal = snapshot.lines.reduce((total, line) => total + line.line_total, 0);
  const shortfalls = wholesaleShortfalls(snapshot.lines);
  const unavailable = snapshot.lines.filter((line) => !line.is_available);
  const blocked = shortfalls.size > 0 || unavailable.length > 0;

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_22rem]">
      <div>
        {error ? (
          <p role="alert" className="mb-4 rounded-sm border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
            {error}
          </p>
        ) : null}

        <ul className={cn("divide-y border-y", isPending && "opacity-60")} aria-busy={isPending}>
          {snapshot.lines.map((line) => (
            <li key={line.cart_item_id} className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center">
              <span
                className="h-14 w-14 shrink-0 rounded-sm border"
                style={{ backgroundColor: line.color_hex }}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <Link
                  href={`/products/${line.product_slug}`}
                  className="font-serif text-xl font-medium underline-offset-4 hover:underline"
                >
                  {line.product_name}
                </Link>
                <p className="mt-0.5 text-sm text-foreground/70">
                  {line.color_name} &middot; {formatPerSuit(line.unit_price)}
                  {line.tier === "wholesale" ? " (wholesale)" : ""}
                </p>
                {!line.is_available ? (
                  <p className="mt-1 text-sm text-danger">
                    {line.stock_suits > 0
                      ? `Only ${suitsLabel(line.stock_suits)} available. Please reduce the quantity.`
                      : "No longer available. Please remove this item."}
                  </p>
                ) : null}
              </div>

              <div className="flex items-center gap-4">
                <div className="inline-flex items-center rounded-sm border border-foreground/25 bg-white">
                  <button
                    type="button"
                    onClick={() => updateQuantity(line, line.quantity - 1)}
                    aria-label={`Decrease ${line.product_name} ${line.color_name}`}
                    className="h-10 w-10 transition-colors hover:bg-primary/60"
                  >
                    &minus;
                  </button>
                  <span className="w-12 text-center text-sm" aria-label={`${line.quantity} suits`}>
                    {line.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(line, line.quantity + 1)}
                    disabled={line.quantity >= line.stock_suits}
                    aria-label={`Increase ${line.product_name} ${line.color_name}`}
                    className="h-10 w-10 transition-colors hover:bg-primary/60 disabled:opacity-40"
                  >
                    +
                  </button>
                </div>
                <p className="w-28 text-right font-medium">{formatPkr(line.line_total)}</p>
                <button
                  type="button"
                  onClick={() => updateQuantity(line, 0)}
                  className="text-sm text-foreground/60 underline-offset-4 hover:text-danger hover:underline"
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <aside className="h-fit rounded-sm border bg-surface p-6" aria-label="Order summary">
        <h2 className="font-serif text-2xl font-medium">Order summary</h2>
        <dl className="mt-5 space-y-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-foreground/70">Total suits</dt>
            <dd>{snapshot.count}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-foreground/70">Subtotal</dt>
            <dd className="font-medium">{formatPkr(subtotal)}</dd>
          </div>
          <div className="flex justify-between text-foreground/60">
            <dt>Shipping</dt>
            <dd>Calculated at checkout</dd>
          </div>
        </dl>

        {[...shortfalls.values()].map((shortfall) => (
          <p key={shortfall.name} className="mt-4 text-sm text-warning">
            Wholesale orders of {shortfall.name} need at least {suitsLabel(shortfall.min)} (you have {shortfall.have}).
          </p>
        ))}

        {blocked ? (
          <Button type="button" className="mt-6 w-full" disabled>
            Fix the items above to continue
          </Button>
        ) : (
          <Button href="/checkout" className="mt-6 w-full">
            {snapshot.authenticated ? "Proceed to checkout" : "Sign in to check out"}
          </Button>
        )}
        <p className="mt-3 text-xs text-foreground/60">
          Prices are confirmed by our server at checkout. Wholesale pricing applies to approved wholesale accounts.
        </p>
      </aside>
    </div>
  );
}
