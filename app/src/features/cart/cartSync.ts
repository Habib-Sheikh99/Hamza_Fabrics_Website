"use client";

import { mergeGuestCartAction } from "./actions";
import { clearGuestCart, readGuestCart } from "./guestCart";

let inflight: Promise<void> | null = null;

/**
 * Moves the browser's guest cart into the signed-in customer's saved cart.
 * Safe to call from several components at once: concurrent calls share one request,
 * so items are never merged twice. If the visitor isn't signed in the server refuses
 * and the guest cart is kept untouched.
 */
export function syncGuestCart(): Promise<void> {
  if (inflight) return inflight;

  const items = readGuestCart();
  if (items.length === 0) return Promise.resolve();

  inflight = mergeGuestCartAction(items)
    .then((result) => {
      if (result.ok) clearGuestCart();
    })
    .catch(() => undefined)
    .finally(() => {
      inflight = null;
    });

  return inflight;
}
