"use client";

import { useActionState, useEffect, useState } from "react";
import { SelectField, TextAreaField, TextField } from "@/components/ui/Field";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { FormAlert } from "@/features/auth/components/AuthForms";
import { calculateShipping } from "@/features/store/services/storeService";
import type { ActionResult } from "@/lib/errors";
import type { BankDetails, CartLine, StoreSettings } from "@/types/database";
import { cn } from "@/utils/cn";
import { formatPkr, suitsLabel } from "@/utils/money";
import { placeOrderAction } from "../actions";

interface CheckoutFormProps {
  lines: CartLine[];
  settings: StoreSettings;
  bank: BankDetails | null;
  defaults: { name: string; email: string; phone: string };
  addresses: { id: string; label: string; address_line: string; city: string; postal_code: string }[];
}

type State = ActionResult | null;

export function CheckoutForm({ lines, settings, bank, defaults, addresses }: CheckoutFormProps) {
  const [state, action] = useActionState<State, FormData>(placeOrderAction, null);
  const [idempotencyKey, setIdempotencyKey] = useState("");
  const [method, setMethod] = useState<"cod" | "bank_transfer">("cod");
  const [address, setAddress] = useState({ line: "", city: "", postal: "" });
  const errors = state?.fieldErrors ?? {};

  // One key per checkout page load: a double click or retry can never create two orders.
  useEffect(() => {
    setIdempotencyKey(crypto.randomUUID());
  }, []);

  const subtotal = lines.reduce((total, line) => total + line.line_total, 0);
  const shipping = calculateShipping(settings, subtotal);
  const total = subtotal + shipping;
  const totalSuits = lines.reduce((sum, line) => sum + line.quantity, 0);

  return (
    <form action={action} className="grid gap-10 lg:grid-cols-[1fr_24rem]" noValidate>
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />

      <div className="space-y-10">
        <FormAlert state={state} />

        <fieldset className="space-y-5">
          <legend className="font-serif text-2xl font-medium">Contact details</legend>
          <TextField
            id="customerName"
            label="Full name"
            defaultValue={defaults.name}
            autoComplete="name"
            required
            error={errors.customerName}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField
              id="email"
              label="Email"
              type="email"
              defaultValue={defaults.email}
              autoComplete="email"
              required
              error={errors.email}
            />
            <TextField
              id="phone"
              label="Phone number"
              type="tel"
              defaultValue={defaults.phone}
              autoComplete="tel"
              required
              error={errors.phone}
            />
          </div>
        </fieldset>

        <fieldset className="space-y-5">
          <legend className="font-serif text-2xl font-medium">Delivery address</legend>
          {addresses.length > 0 ? (
            <SelectField
              id="savedAddress"
              name="savedAddress"
              label="Use a saved address"
              defaultValue=""
              onChange={(event) => {
                const saved = addresses.find((item) => item.id === event.target.value);
                if (saved) setAddress({ line: saved.address_line, city: saved.city, postal: saved.postal_code });
              }}
            >
              <option value="">Enter a new address</option>
              {addresses.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label} – {item.address_line}, {item.city}
                </option>
              ))}
            </SelectField>
          ) : null}
          <TextAreaField
            id="address"
            label="Address"
            rows={2}
            required
            autoComplete="street-address"
            value={address.line}
            onChange={(event) => setAddress((current) => ({ ...current, line: event.target.value }))}
            error={errors.address}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField
              id="city"
              label="City"
              required
              autoComplete="address-level2"
              value={address.city}
              onChange={(event) => setAddress((current) => ({ ...current, city: event.target.value }))}
              error={errors.city}
            />
            <TextField
              id="postalCode"
              label="Postal code (optional)"
              autoComplete="postal-code"
              value={address.postal}
              onChange={(event) => setAddress((current) => ({ ...current, postal: event.target.value }))}
              error={errors.postalCode}
            />
          </div>
          <TextAreaField
            id="instructions"
            label="Delivery instructions (optional)"
            rows={2}
            placeholder="Landmark, preferred delivery time…"
            error={errors.instructions}
          />
        </fieldset>

        <fieldset>
          <legend className="font-serif text-2xl font-medium">Payment method</legend>
          {errors.paymentMethod ? (
            <p role="alert" className="mt-2 text-xs font-medium text-danger">
              {errors.paymentMethod}
            </p>
          ) : null}
          <div className="mt-4 space-y-3">
            {(
              [
                { value: "cod", title: "Cash on delivery", text: "Pay in cash when your order arrives." },
                {
                  value: "bank_transfer",
                  title: "Bank transfer",
                  text: "Transfer the total to our bank account, then upload your receipt on the order page.",
                },
              ] as const
            ).map((option) => (
              <label
                key={option.value}
                className={cn(
                  "flex cursor-pointer gap-3 rounded-sm border bg-surface p-4 transition-colors",
                  method === option.value ? "border-accent-dark" : "hover:border-foreground/40",
                )}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value={option.value}
                  checked={method === option.value}
                  onChange={() => setMethod(option.value)}
                  className="mt-1 accent-accent-dark"
                />
                <span>
                  <span className="block font-medium">{option.title}</span>
                  <span className="block text-sm text-foreground/70">{option.text}</span>
                </span>
              </label>
            ))}
          </div>

          {method === "bank_transfer" ? (
            <div className="mt-4 rounded-sm bg-primary/40 p-5 text-sm">
              {bank && (bank.account_number || bank.iban) ? (
                <dl className="space-y-1.5">
                  {bank.bank_name ? <Row label="Bank" value={bank.bank_name} /> : null}
                  {bank.account_title ? <Row label="Account title" value={bank.account_title} /> : null}
                  {bank.account_number ? <Row label="Account number" value={bank.account_number} /> : null}
                  {bank.iban ? <Row label="IBAN" value={bank.iban} /> : null}
                  {bank.instructions ? <p className="pt-2 text-foreground/70">{bank.instructions}</p> : null}
                </dl>
              ) : (
                <p>Bank details haven&rsquo;t been added yet. Please choose cash on delivery or contact us.</p>
              )}
            </div>
          ) : null}
          <p className="mt-3 text-xs text-foreground/60">
            Online card and wallet payments (Safepay, PayFast, JazzCash, Easypaisa) are not available yet.
          </p>
        </fieldset>
      </div>

      <aside className="h-fit rounded-sm border bg-surface p-6" aria-label="Order summary">
        <h2 className="font-serif text-2xl font-medium">Order summary</h2>
        <ul className="mt-5 divide-y text-sm">
          {lines.map((line) => (
            <li key={line.cart_item_id} className="flex justify-between gap-4 py-3">
              <span>
                <span className="block font-medium">{line.product_name}</span>
                <span className="block text-foreground/70">
                  {line.color_name} &middot; {suitsLabel(line.quantity)} &times; {formatPkr(line.unit_price)}
                </span>
              </span>
              <span className="font-medium">{formatPkr(line.line_total)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-2 border-t pt-4 text-sm">
          <Row label={`Subtotal (${suitsLabel(totalSuits)})`} value={formatPkr(subtotal)} />
          <Row label="Shipping" value={shipping === 0 ? "Free" : formatPkr(shipping)} />
          <div className="flex justify-between border-t pt-3 text-base font-medium">
            <dt>Total</dt>
            <dd>{formatPkr(total)}</dd>
          </div>
        </dl>
        <SubmitButton className="mt-6 w-full" pendingLabel="Placing order…">
          Place order
        </SubmitButton>
        <p className="mt-3 text-xs text-foreground/60">
          Your order total is confirmed by our server when you place the order.
        </p>
      </aside>
    </form>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-foreground/70">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}
