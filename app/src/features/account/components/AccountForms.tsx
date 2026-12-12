"use client";

import { useRouter } from "next/navigation";
import { useActionState, useRef, useState } from "react";
import { TextAreaField, TextField } from "@/components/ui/Field";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { Button } from "@/components/ui/Button";
import { FormAlert } from "@/features/auth/components/AuthForms";
import type { ActionResult } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";
import { PAYMENT_RECEIPTS_BUCKET } from "@/lib/storage";
import { addAddressAction, applyWholesaleAction, submitReceiptAction } from "../actions";

type State = ActionResult | null;

export function AddressForm() {
  const [state, action] = useActionState<State, FormData>(addAddressAction, null);
  const errors = state?.fieldErrors ?? {};
  // Remount (and so clear) the form after a successful save.
  const formKey = state?.ok ? "saved" : "editing";

  return (
    <form key={formKey} action={action} className="space-y-5" noValidate>
      <FormAlert state={state} />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField id="label" label="Label" placeholder="Home, Shop…" required error={errors.label} />
        <TextField id="recipientName" label="Recipient name" required error={errors.recipientName} />
      </div>
      <TextField id="phone" label="Phone number" type="tel" required error={errors.phone} />
      <TextAreaField id="addressLine" label="Address" rows={2} required error={errors.addressLine} />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField id="city" label="City" required error={errors.city} />
        <TextField id="postalCode" label="Postal code (optional)" error={errors.postalCode} />
      </div>
      <SubmitButton pendingLabel="Saving…">Save address</SubmitButton>
    </form>
  );
}

export function WholesaleApplicationForm() {
  const [state, action] = useActionState<State, FormData>(applyWholesaleAction, null);
  const errors = state?.fieldErrors ?? {};

  if (state?.ok) return <FormAlert state={state} />;

  return (
    <form action={action} className="space-y-5" noValidate>
      <FormAlert state={state} />
      <TextField id="businessName" label="Business name" required error={errors.businessName} />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField id="businessCity" label="City" error={errors.businessCity} />
        <TextField id="businessPhone" label="Business phone" type="tel" error={errors.businessPhone} />
      </div>
      <TextField id="taxNumber" label="NTN (optional)" error={errors.taxNumber} />
      <TextAreaField
        id="message"
        label="Tell us about your business (optional)"
        rows={3}
        error={errors.message}
      />
      <SubmitButton pendingLabel="Submitting…">Apply for wholesale</SubmitButton>
    </form>
  );
}

const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

/**
 * Uploads a bank-transfer receipt straight to the PRIVATE `payment-receipts` bucket,
 * inside the customer's own folder (storage policies enforce this), then records it
 * through a database function that re-checks order ownership.
 */
export function ReceiptUpload({ orderId, userId }: { orderId: string; userId: string }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<ActionResult | null>(null);

  async function handleSubmit() {
    const file = inputRef.current?.files?.[0];
    if (!file) return setMessage({ ok: false, message: "Choose your receipt (photo or PDF) first." });
    if (!ALLOWED_TYPES.includes(file.type)) {
      return setMessage({ ok: false, message: "Receipts must be a JPG, PNG, WebP image or a PDF." });
    }
    if (file.size > MAX_RECEIPT_BYTES) return setMessage({ ok: false, message: "The file must be under 5 MB." });

    setBusy(true);
    setMessage(null);

    const extension = file.type === "application/pdf" ? "pdf" : file.type.split("/")[1];
    const path = `${userId}/${orderId}-${Date.now()}.${extension}`;

    const supabase = createClient();
    const { error: uploadError } = await supabase.storage
      .from(PAYMENT_RECEIPTS_BUCKET)
      .upload(path, file, { contentType: file.type, upsert: false });

    if (uploadError) {
      setBusy(false);
      return setMessage({ ok: false, message: "The upload failed. Please try again." });
    }

    const result = await submitReceiptAction({ orderId, path, reference });
    setBusy(false);
    setMessage(result);
    if (result.ok) router.refresh();
  }

  return (
    <div className="space-y-4">
      <FormAlert state={message} />
      <div>
        <label htmlFor="receipt" className="block text-sm font-medium">
          Receipt (JPG, PNG, WebP or PDF, max 5 MB)
        </label>
        <input
          id="receipt"
          ref={inputRef}
          type="file"
          accept={ALLOWED_TYPES.join(",")}
          className="mt-1.5 block w-full text-sm file:mr-3 file:rounded-sm file:border-0 file:bg-primary file:px-4 file:py-2 file:text-sm file:font-medium"
        />
      </div>
      <TextField
        id="reference"
        label="Transaction reference (optional)"
        value={reference}
        onChange={(event) => setReference(event.target.value)}
        maxLength={120}
      />
      <Button type="button" onClick={handleSubmit} disabled={busy} aria-busy={busy}>
        {busy ? "Uploading…" : "Submit receipt"}
      </Button>
    </div>
  );
}
