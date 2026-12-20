"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import type { ProductVariant, WholesaleTerms } from "@/features/catalog/types";
import { formatPerSuit, formatPkr, suitsLabel } from "@/utils/money";
import { cn } from "@/utils/cn";
import { addToCartAction } from "../actions";
import { addToGuestCart, notifyCartChanged } from "../guestCart";

interface AddToCartProps {
  productName: string;
  variants: ProductVariant[];
  /** Retail price in PKR per suit. Undefined when the product has no price yet. */
  retailPrice?: number;
  /** Provided only for approved wholesale customers (RLS hides it from everyone else). */
  wholesale: WholesaleTerms | null;
}

/**
 * Colour + quantity (in suits) picker. It shows prices for convenience only:
 * the cart and checkout always recalculate prices and eligibility on the server.
 */
export function AddToCart({ productName, variants, retailPrice, wholesale }: AddToCartProps) {
  const firstInStock = variants.find((variant) => variant.stock > 0) ?? variants[0];
  const [variantId, setVariantId] = useState(firstInStock?.id ?? "");
  const [quantity, setQuantity] = useState(wholesale ? wholesale.minQuantity : 1);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const selected = variants.find((variant) => variant.id === variantId);
  const maxQuantity = selected?.stock ?? 0;
  const canBuy = retailPrice !== undefined && variants.length > 0;
  const unitPrice = wholesale ? wholesale.price : retailPrice;
  const meetsMinimum = !wholesale || quantity >= wholesale.minQuantity;

  function changeQuantity(next: number) {
    setMessage(null);
    if (!Number.isFinite(next)) return;
    setQuantity(Math.max(1, Math.min(Math.floor(next), Math.max(maxQuantity, 1))));
  }

  function handleAdd() {
    if (!selected) return;
    setMessage(null);

    startTransition(async () => {
      const result = await addToCartAction(selected.id, quantity);
      if (!result.ok) {
        setMessage({ ok: false, text: result.message ?? "Couldn't add to cart." });
        return;
      }
      // Guests keep their cart in this browser until they sign in.
      if (result.data && !result.data.authenticated) addToGuestCart(selected.id, quantity);
      notifyCartChanged();
      setMessage({ ok: true, text: `${suitsLabel(quantity)} of ${productName} (${selected.colorName}) added.` });
    });
  }

  if (!canBuy || retailPrice === undefined) {
    return (
      <p className="rounded-sm border bg-surface p-4 text-sm text-foreground/70">
        Pricing for this fabric isn&rsquo;t available online yet. Please send us an inquiry on WhatsApp.
      </p>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="font-serif text-3xl font-medium">
          {formatPerSuit(unitPrice ?? retailPrice)}
        </p>
        {wholesale ? (
          <p className="mt-1 text-sm text-foreground/70">
            Your wholesale price. Retail is {formatPerSuit(retailPrice)}. Minimum order for this product:{" "}
            {suitsLabel(wholesale.minQuantity)}.
          </p>
        ) : null}
      </div>

      <fieldset>
        <legend className="text-sm font-medium">
          Colour{selected ? <span className="font-normal text-foreground/70">: {selected.colorName}</span> : null}
        </legend>
        <div className="mt-2 flex flex-wrap gap-2.5">
          {variants.map((variant) => {
            const soldOut = variant.stock < 1;
            return (
              <button
                key={variant.id}
                type="button"
                disabled={soldOut}
                onClick={() => {
                  setVariantId(variant.id);
                  setMessage(null);
                  setQuantity((current) => Math.min(current, Math.max(variant.stock, 1)));
                }}
                aria-pressed={variant.id === variantId}
                aria-label={`${variant.colorName}${soldOut ? " (sold out)" : ""}`}
                title={`${variant.colorName}${soldOut ? " – sold out" : ""}`}
                className={cn(
                  "h-9 w-9 rounded-full border-2 transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-40",
                  variant.id === variantId ? "border-accent-dark ring-2 ring-accent-dark/30" : "border-foreground/20",
                )}
                style={{ backgroundColor: variant.hex }}
              />
            );
          })}
        </div>
        {selected ? (
          <p className={cn("mt-2 text-sm", selected.stock > 0 ? "text-foreground/70" : "text-danger")}>
            {selected.stock > 0 ? `${suitsLabel(selected.stock)} in stock` : "Sold out in this colour"}
          </p>
        ) : null}
      </fieldset>

      <div>
        <label htmlFor="suit-quantity" className="text-sm font-medium">
          Quantity (suits)
        </label>
        <div className="mt-2 inline-flex items-center rounded-sm border border-foreground/25 bg-white">
          <button
            type="button"
            onClick={() => changeQuantity(quantity - 1)}
            disabled={quantity <= 1}
            aria-label="Decrease quantity"
            className="h-11 w-11 text-lg transition-colors hover:bg-primary/60 disabled:opacity-40"
          >
            &minus;
          </button>
          <input
            id="suit-quantity"
            type="number"
            inputMode="numeric"
            min={1}
            max={Math.max(maxQuantity, 1)}
            value={quantity}
            onChange={(event) => changeQuantity(Number(event.target.value))}
            className="h-11 w-16 border-x border-foreground/15 bg-transparent text-center text-sm focus:outline-none"
          />
          <button
            type="button"
            onClick={() => changeQuantity(quantity + 1)}
            disabled={quantity >= maxQuantity}
            aria-label="Increase quantity"
            className="h-11 w-11 text-lg transition-colors hover:bg-primary/60 disabled:opacity-40"
          >
            +
          </button>
        </div>
        {unitPrice !== undefined ? (
          <p className="mt-2 text-sm text-foreground/70">
            {suitsLabel(quantity)} &times; {formatPkr(unitPrice)} = {" "}
            <span className="font-medium text-foreground">{formatPkr(unitPrice * quantity)}</span>
          </p>
        ) : null}
        {!meetsMinimum && wholesale ? (
          <p className="mt-1 text-sm text-warning">
            Wholesale orders need at least {suitsLabel(wholesale.minQuantity)} of this product.
          </p>
        ) : null}
      </div>

      <Button
        type="button"
        className="w-full"
        onClick={handleAdd}
        disabled={isPending || !selected || selected.stock < 1 || !meetsMinimum}
        aria-busy={isPending}
      >
        {isPending ? "Adding…" : "Add to cart"}
      </Button>

      {message ? (
        <p role="status" className={cn("text-sm", message.ok ? "text-success" : "text-danger")}>
          {message.text}{" "}
          {message.ok ? (
            <Link href="/cart" className="font-medium underline underline-offset-4">
              View cart
            </Link>
          ) : null}
        </p>
      ) : null}
    </div>
  );
}
