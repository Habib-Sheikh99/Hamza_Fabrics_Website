"use client";

import type { GuestCartItem } from "./actions";

/**
 * Guest cart storage. Only variant ids and quantities (in suits) are stored in the
 * browser; prices are NEVER stored here and are always recalculated on the server.
 */
const STORAGE_KEY = "hf_guest_cart_v1";
export const CART_CHANGED_EVENT = "hf-cart-changed";

export function readGuestCart(): GuestCartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is GuestCartItem =>
          typeof item === "object" &&
          item !== null &&
          typeof (item as GuestCartItem).variantId === "string" &&
          Number.isInteger((item as GuestCartItem).quantity) &&
          (item as GuestCartItem).quantity > 0,
      )
      .slice(0, 100);
  } catch {
    return [];
  }
}

function writeGuestCart(items: GuestCartItem[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Storage unavailable (private mode, quota): the cart simply won't persist.
  }
  notifyCartChanged();
}

export function notifyCartChanged(): void {
  window.dispatchEvent(new Event(CART_CHANGED_EVENT));
}

export function addToGuestCart(variantId: string, quantity: number): void {
  const items = readGuestCart();
  const existing = items.find((item) => item.variantId === variantId);
  if (existing) existing.quantity += quantity;
  else items.push({ variantId, quantity });
  writeGuestCart(items);
}

export function setGuestQuantity(variantId: string, quantity: number): void {
  const items = readGuestCart().filter((item) => item.variantId !== variantId);
  if (quantity > 0) items.push({ variantId, quantity });
  writeGuestCart(items);
}

export function clearGuestCart(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  notifyCartChanged();
}
