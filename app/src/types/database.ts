/**
 * Hand-written row types for the Supabase tables (see supabase/migrations).
 * Money values are PKR per suit. Stock and quantities are counted in suits.
 * Postgres `numeric` columns arrive as numbers through supabase-js; helpers in
 * utils/money.ts normalise them defensively.
 */

export type AppRole = "customer" | "admin";
export type WholesaleStatus = "none" | "pending" | "approved" | "rejected";
export type ProductStatus = "draft" | "published" | "archived";
export type PricingTier = "retail" | "wholesale";
export type OrderStatus = "pending" | "confirmed" | "processing" | "shipped" | "delivered" | "cancelled";
export type PaymentMethod = "cod" | "bank_transfer" | "online";
export type PaymentStatus =
  | "pending"
  | "awaiting_verification"
  | "paid"
  | "failed"
  | "refunded"
  | "cancelled";

export interface Profile {
  id: string;
  full_name: string;
  phone: string;
  role: AppRole;
  wholesale_status: WholesaleStatus;
  is_active: boolean;
  created_at: string;
}

export interface Address {
  id: string;
  user_id: string;
  label: string;
  recipient_name: string;
  phone: string;
  address_line: string;
  city: string;
  postal_code: string;
  is_default: boolean;
}

export interface Order {
  id: string;
  order_number: string;
  user_id: string;
  status: OrderStatus;
  pricing_tier: PricingTier;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  delivery_address: string;
  delivery_city: string;
  delivery_postal_code: string;
  delivery_instructions: string;
  subtotal: number;
  shipping_amount: number;
  total: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  created_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_name: string;
  color_name: string;
  quantity: number;
  unit_price: number;
  line_total: number;
}

export interface Payment {
  id: string;
  order_id: string;
  method: PaymentMethod;
  status: PaymentStatus;
  amount: number;
  receipt_path: string | null;
  transfer_reference: string | null;
  submitted_at: string | null;
  verified_at: string | null;
}

export interface WholesaleApplication {
  id: string;
  user_id: string;
  business_name: string;
  business_city: string;
  business_phone: string;
  tax_number: string;
  message: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
}

export interface StoreSettings {
  store_name: string;
  contact_email: string;
  contact_phone: string;
  whatsapp_number: string;
  contact_address: string;
  shipping_flat_rate: number;
  free_shipping_threshold: number | null;
  shipping_policy: string;
  return_policy: string;
}

export interface BankDetails {
  bank_name: string;
  account_title: string;
  account_number: string;
  iban: string;
  instructions: string;
}

export interface CartLine {
  cart_item_id: string;
  variant_id: string;
  product_id: string;
  product_name: string;
  product_slug: string;
  color_name: string;
  color_hex: string;
  quantity: number;
  stock_suits: number;
  unit_price: number;
  line_total: number;
  tier: PricingTier;
  min_wholesale_qty: number | null;
  is_available: boolean;
}
