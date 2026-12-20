"use client";

import { useRouter } from "next/navigation";
import { useActionState, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { SelectField, TextAreaField, TextField } from "@/components/ui/Field";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { FormAlert } from "@/features/auth/components/AuthForms";
import type { ActionResult } from "@/lib/errors";
import { PRODUCT_IMAGES_BUCKET } from "@/lib/storage";
import { createClient } from "@/lib/supabase/client";
import {
  addProductImageAction,
  saveProductAction,
  saveSettingsAction,
  saveTaxonomyAction,
  saveVariantAction,
} from "../actions";

type State = ActionResult | null;

export interface ProductFormValues {
  id?: string;
  name: string;
  slug: string;
  sku: string;
  description: string;
  categoryId: string;
  gender: "men" | "women" | "unisex";
  fabricType: string;
  specifications: string;
  retailPrice: string;
  wholesalePrice: string;
  minWholesaleQty: string;
  status: "draft" | "published" | "archived";
  featured: boolean;
  collectionIds: string[];
}

interface Option {
  id: string;
  name: string;
}

export function ProductForm({
  values,
  categories,
  collections,
}: {
  values: ProductFormValues;
  categories: Option[];
  collections: Option[];
}) {
  const [state, action] = useActionState<State, FormData>(saveProductAction, null);
  const errors = state?.fieldErrors ?? {};

  return (
    <form action={action} className="space-y-6" noValidate>
      {values.id ? <input type="hidden" name="id" value={values.id} /> : null}
      <FormAlert state={state} />

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField id="name" label="Product name" defaultValue={values.name} required error={errors.name} />
        <TextField
          id="slug"
          label="URL slug"
          defaultValue={values.slug}
          hint="Leave blank to generate from the name."
          error={errors.slug}
        />
        <TextField id="sku" label="Product code (SKU)" defaultValue={values.sku} error={errors.sku} />
        <TextField id="fabricType" label="Fabric type" defaultValue={values.fabricType} error={errors.fabricType} />
        <SelectField id="categoryId" label="Category" defaultValue={values.categoryId}>
          <option value="">No category</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </SelectField>
        <SelectField id="gender" label="Audience" defaultValue={values.gender}>
          <option value="unisex">Unisex</option>
          <option value="men">Men</option>
          <option value="women">Women</option>
        </SelectField>
      </div>

      <TextAreaField id="description" label="Description" rows={4} defaultValue={values.description} error={errors.description} />
      <TextAreaField
        id="specifications"
        label="Specifications"
        rows={5}
        defaultValue={values.specifications}
        hint="One per line, as  Label: Value  (e.g. Weave: Plain)."
        error={errors.specifications}
      />

      <fieldset className="rounded-sm border bg-surface p-5">
        <legend className="px-2 font-serif text-xl font-medium">Pricing (PKR per suit)</legend>
        <div className="grid gap-5 sm:grid-cols-3">
          <TextField
            id="retailPrice"
            label="Retail price per suit"
            type="number"
            min={0}
            step="1"
            inputMode="decimal"
            defaultValue={values.retailPrice}
            error={errors.retailPrice}
          />
          <TextField
            id="wholesalePrice"
            label="Wholesale price per suit"
            type="number"
            min={0}
            step="1"
            inputMode="decimal"
            defaultValue={values.wholesalePrice}
            hint="Leave blank for no wholesale price."
            error={errors.wholesalePrice}
          />
          <TextField
            id="minWholesaleQty"
            label="Minimum wholesale order (suits)"
            type="number"
            min={1}
            step="1"
            inputMode="numeric"
            defaultValue={values.minWholesaleQty}
            error={errors.minWholesaleQty}
          />
        </div>
      </fieldset>

      {collections.length > 0 ? (
        <fieldset>
          <legend className="text-sm font-medium">Collections</legend>
          <div className="mt-2 flex flex-wrap gap-4">
            {collections.map((collection) => (
              <label key={collection.id} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  name="collectionIds"
                  value={collection.id}
                  defaultChecked={values.collectionIds.includes(collection.id)}
                  className="accent-accent-dark"
                />
                {collection.name}
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField id="status" label="Status" defaultValue={values.status} hint="Only published products appear in the shop.">
          <option value="draft">Draft (hidden)</option>
          <option value="published">Published</option>
          <option value="archived">Archived (hidden)</option>
        </SelectField>
        <label className="flex items-center gap-2 pt-7 text-sm font-medium">
          <input type="checkbox" name="featured" defaultChecked={values.featured} className="accent-accent-dark" />
          Featured on the home page
        </label>
      </div>

      <SubmitButton pendingLabel="Saving…">{values.id ? "Save product" : "Create product"}</SubmitButton>
    </form>
  );
}

export function VariantForm({
  productId,
  variant,
}: {
  productId: string;
  variant?: { id: string; colorName: string; colorHex: string; stock: number; lowStock: number };
}) {
  const [state, action] = useActionState<State, FormData>(saveVariantAction, null);
  const errors = state?.fieldErrors ?? {};

  return (
    <form
      key={variant ? variant.id : state?.ok ? "added" : "new"}
      action={action}
      className="grid items-start gap-3 sm:grid-cols-[1fr_7rem_8rem_8rem_auto]"
      noValidate
    >
      <input type="hidden" name="productId" value={productId} />
      {variant ? <input type="hidden" name="id" value={variant.id} /> : null}
      <TextField id={`color-${variant?.id ?? "new"}`} name="colorName" label="Colour" defaultValue={variant?.colorName} required error={errors.colorName} />
      <TextField
        id={`hex-${variant?.id ?? "new"}`}
        name="colorHex"
        label="Hex"
        defaultValue={variant?.colorHex ?? "#CCCCCC"}
        error={errors.colorHex}
      />
      <TextField
        id={`stock-${variant?.id ?? "new"}`}
        name="stock"
        label="Stock (suits)"
        type="number"
        min={0}
        step="1"
        defaultValue={variant?.stock ?? 0}
        error={errors.stock}
      />
      <TextField
        id={`low-${variant?.id ?? "new"}`}
        name="lowStock"
        label="Low-stock alert"
        type="number"
        min={0}
        step="1"
        defaultValue={variant?.lowStock ?? 10}
        error={errors.lowStock}
      />
      <div className="pt-[1.65rem]">
        <SubmitButton variant="outline" pendingLabel="Saving…">
          {variant ? "Update" : "Add colour"}
        </SubmitButton>
      </div>
      {state?.message && !state.ok ? (
        <p role="alert" className="text-xs font-medium text-danger sm:col-span-5">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

/** Uploads to the public product-images bucket (admin-only by storage policy), then registers the image. */
export function ImageUploader({
  productId,
  variants,
}: {
  productId: string;
  variants: { id: string; colorName: string }[];
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [variantId, setVariantId] = useState("");
  const [alt, setAlt] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<ActionResult | null>(null);

  async function handleUpload() {
    const file = inputRef.current?.files?.[0];
    if (!file) return setMessage({ ok: false, message: "Choose an image first." });
    const extension = IMAGE_TYPES[file.type];
    if (!extension) return setMessage({ ok: false, message: "Use a JPG, PNG, WebP or AVIF image." });
    if (file.size > MAX_IMAGE_BYTES) return setMessage({ ok: false, message: "Images must be under 5 MB." });

    setBusy(true);
    setMessage(null);
    const path = `${productId}/${crypto.randomUUID()}.${extension}`;

    const supabase = createClient();
    const { error } = await supabase.storage
      .from(PRODUCT_IMAGES_BUCKET)
      .upload(path, file, { contentType: file.type, upsert: false });
    if (error) {
      setBusy(false);
      return setMessage({ ok: false, message: "Upload failed. Make sure migration 0004 was run and you are signed in as admin." });
    }

    const result = await addProductImageAction({ productId, variantId, path, alt });
    setBusy(false);
    setMessage(result);
    if (result.ok) {
      if (inputRef.current) inputRef.current.value = "";
      setAlt("");
      router.refresh();
    }
  }

  return (
    <div className="space-y-4">
      <FormAlert state={message} />
      <input
        ref={inputRef}
        type="file"
        accept={Object.keys(IMAGE_TYPES).join(",")}
        aria-label="Product image"
        className="block w-full text-sm file:mr-3 file:rounded-sm file:border-0 file:bg-primary file:px-4 file:py-2 file:text-sm file:font-medium"
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          id="imageVariant"
          name="imageVariant"
          label="Colour (optional)"
          value={variantId}
          onChange={(event) => setVariantId(event.target.value)}
        >
          <option value="">All colours</option>
          {variants.map((variant) => (
            <option key={variant.id} value={variant.id}>
              {variant.colorName}
            </option>
          ))}
        </SelectField>
        <TextField
          id="imageAlt"
          name="imageAlt"
          label="Description (alt text)"
          value={alt}
          onChange={(event) => setAlt(event.target.value)}
          maxLength={160}
        />
      </div>
      <Button type="button" onClick={handleUpload} disabled={busy} aria-busy={busy}>
        {busy ? "Uploading…" : "Upload image"}
      </Button>
    </div>
  );
}

export function TaxonomyForm({
  kind,
  item,
}: {
  kind: "categories" | "collections";
  item?: { id: string; name: string; slug: string; description: string };
}) {
  const [state, action] = useActionState<State, FormData>(saveTaxonomyAction, null);
  const errors = state?.fieldErrors ?? {};

  return (
    <form key={item ? item.id : state?.ok ? "added" : "new"} action={action} className="space-y-4" noValidate>
      <input type="hidden" name="kind" value={kind} />
      {item ? <input type="hidden" name="id" value={item.id} /> : null}
      {state?.message && !state.ok ? <FormAlert state={state} /> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField id={`tax-name-${item?.id ?? "new"}`} name="name" label="Name" defaultValue={item?.name} required error={errors.name} />
        <TextField id={`tax-slug-${item?.id ?? "new"}`} name="slug" label="URL slug" defaultValue={item?.slug} hint="Blank = auto." />
      </div>
      <TextField id={`tax-desc-${item?.id ?? "new"}`} name="description" label="Description" defaultValue={item?.description} />
      <SubmitButton variant="outline" pendingLabel="Saving…">
        {item ? "Update" : "Add"}
      </SubmitButton>
    </form>
  );
}

export interface SettingsValues {
  store_name: string;
  contact_email: string;
  contact_phone: string;
  whatsapp_number: string;
  contact_address: string;
  bank_name: string;
  bank_account_title: string;
  bank_account_number: string;
  bank_iban: string;
  bank_instructions: string;
  shipping_flat_rate: string;
  free_shipping_threshold: string;
  shipping_policy: string;
  return_policy: string;
}

export function SettingsForm({ values }: { values: SettingsValues }) {
  const [state, action] = useActionState<State, FormData>(saveSettingsAction, null);
  const errors = state?.fieldErrors ?? {};

  return (
    <form action={action} className="space-y-8" noValidate>
      <FormAlert state={state} />

      <fieldset className="space-y-5">
        <legend className="font-serif text-2xl font-medium">Store contact</legend>
        <TextField id="storeName" label="Store name" defaultValue={values.store_name} required error={errors.storeName} />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField id="contactEmail" label="Contact email" type="email" defaultValue={values.contact_email} error={errors.contactEmail} />
          <TextField id="contactPhone" label="Contact phone" defaultValue={values.contact_phone} error={errors.contactPhone} />
          <TextField
            id="whatsappNumber"
            label="WhatsApp number"
            defaultValue={values.whatsapp_number}
            hint="Digits only with country code, e.g. 923001234567."
            error={errors.whatsappNumber}
          />
          <TextField id="contactAddress" label="Address" defaultValue={values.contact_address} error={errors.contactAddress} />
        </div>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="font-serif text-2xl font-medium">Bank transfer details</legend>
        <p className="text-sm text-foreground/70">Shown only to signed-in customers who choose bank transfer.</p>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField id="bankName" label="Bank name" defaultValue={values.bank_name} error={errors.bankName} />
          <TextField id="bankAccountTitle" label="Account title" defaultValue={values.bank_account_title} error={errors.bankAccountTitle} />
          <TextField id="bankAccountNumber" label="Account number" defaultValue={values.bank_account_number} error={errors.bankAccountNumber} />
          <TextField id="bankIban" label="IBAN" defaultValue={values.bank_iban} error={errors.bankIban} />
        </div>
        <TextAreaField id="bankInstructions" label="Instructions for customers" rows={2} defaultValue={values.bank_instructions} error={errors.bankInstructions} />
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="font-serif text-2xl font-medium">Shipping (PKR)</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            id="shippingFlatRate"
            label="Flat shipping charge"
            type="number"
            min={0}
            step="1"
            defaultValue={values.shipping_flat_rate}
            error={errors.shippingFlatRate}
          />
          <TextField
            id="freeShippingThreshold"
            label="Free shipping above (subtotal)"
            type="number"
            min={0}
            step="1"
            defaultValue={values.free_shipping_threshold}
            hint="Leave blank for no free-shipping threshold."
            error={errors.freeShippingThreshold}
          />
        </div>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="font-serif text-2xl font-medium">Policies</legend>
        <TextAreaField id="shippingPolicy" label="Shipping policy" rows={4} defaultValue={values.shipping_policy} error={errors.shippingPolicy} />
        <TextAreaField id="returnPolicy" label="Return policy" rows={4} defaultValue={values.return_policy} error={errors.returnPolicy} />
      </fieldset>

      <SubmitButton pendingLabel="Saving…">Save settings</SubmitButton>
    </form>
  );
}
