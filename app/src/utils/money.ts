import { formatPrice } from "./format";

export const CURRENCY = "PKR";

/** Formats an amount in Pakistani rupees, e.g. "PKR 4,500". */
export function formatPkr(amount: number): string {
  return formatPrice(amount, CURRENCY);
}

/** Per-suit price label. Every price on the site is per suit; metres are never used. */
export function formatPerSuit(amount: number): string {
  return `${formatPkr(amount)} per suit`;
}

export function suitsLabel(quantity: number): string {
  return `${quantity} ${quantity === 1 ? "suit" : "suits"}`;
}
