-- =============================================================================
-- Hamza Fabrics - 0001 schema
-- Run in: Supabase Dashboard > SQL Editor (run files in numeric order).
-- All sales, prices and stock are per SUIT. Metres are never used.
-- =============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- enums -----
create type public.app_role as enum ('customer', 'admin');
create type public.wholesale_status as enum ('none', 'pending', 'approved', 'rejected');
create type public.product_status as enum ('draft', 'published', 'archived');
create type public.product_gender as enum ('men', 'women', 'unisex');
create type public.pricing_tier as enum ('retail', 'wholesale');
create type public.order_status as enum
  ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled');
create type public.payment_method as enum ('cod', 'bank_transfer', 'online');
create type public.payment_status as enum
  ('pending', 'awaiting_verification', 'paid', 'failed', 'refunded', 'cancelled');
create type public.application_status as enum ('pending', 'approved', 'rejected');

-- ------------------------------------------------------- shared trigger -----
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ------------------------------------------------------------ profiles -----
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  phone text not null default '' check (char_length(phone) <= 30),
  role public.app_role not null default 'customer',
  wholesale_status public.wholesale_status not null default 'none',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- ------------------------------------------------- categories/collections ---
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text not null default '',
  image_path text,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger categories_updated_at before update on public.categories
  for each row execute function public.set_updated_at();

create table public.collections (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text not null default '',
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger collections_updated_at before update on public.collections
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------- products -----
-- retail_price is PKR per suit. Wholesale terms live in product_wholesale_terms
-- so that they can be hidden from the public by RLS.
create table public.products (
  id uuid primary key default gen_random_uuid(),
  sku text unique,
  name text not null check (char_length(name) between 1 and 160),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text not null default '',
  category_id uuid references public.categories (id) on delete set null,
  gender public.product_gender not null default 'unisex',
  fabric_type text not null default '',
  specifications jsonb not null default '[]'::jsonb,
  retail_price numeric(12, 2) check (retail_price is null or retail_price >= 0),
  status public.product_status not null default 'draft',
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- A product cannot be published without a real retail price.
  constraint published_requires_price check (status <> 'published' or retail_price is not null)
);
create index products_category_idx on public.products (category_id);
create index products_status_idx on public.products (status);
create index products_featured_idx on public.products (featured) where featured;
create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();

create table public.product_wholesale_terms (
  product_id uuid primary key references public.products (id) on delete cascade,
  wholesale_price numeric(12, 2) not null check (wholesale_price >= 0),
  min_wholesale_qty int not null default 1 check (min_wholesale_qty >= 1),
  updated_at timestamptz not null default now()
);
create trigger wholesale_terms_updated_at before update on public.product_wholesale_terms
  for each row execute function public.set_updated_at();

create table public.product_collections (
  product_id uuid not null references public.products (id) on delete cascade,
  collection_id uuid not null references public.collections (id) on delete cascade,
  primary key (product_id, collection_id)
);
create index product_collections_collection_idx on public.product_collections (collection_id);

-- Colour variants. stock_suits is the inventory in SUITS.
create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  color_name text not null check (char_length(color_name) between 1 and 60),
  color_hex text not null default '#CCCCCC' check (color_hex ~ '^#[0-9A-Fa-f]{6}$'),
  sku text unique,
  stock_suits int not null default 0 check (stock_suits >= 0),
  low_stock_threshold int not null default 10 check (low_stock_threshold >= 0),
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, color_name)
);
create index product_variants_product_idx on public.product_variants (product_id);
create trigger product_variants_updated_at before update on public.product_variants
  for each row execute function public.set_updated_at();

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  variant_id uuid references public.product_variants (id) on delete set null,
  -- Either a path inside the public `product-images` bucket or a site-relative path.
  path text not null check (char_length(path) <= 500),
  alt text not null default '',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index product_images_product_idx on public.product_images (product_id);

-- ---------------------------------------------------------- carts/addresses -
create table public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger carts_updated_at before update on public.carts
  for each row execute function public.set_updated_at();

create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts (id) on delete cascade,
  variant_id uuid not null references public.product_variants (id) on delete cascade,
  quantity int not null check (quantity between 1 and 100000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (cart_id, variant_id)
);
create trigger cart_items_updated_at before update on public.cart_items
  for each row execute function public.set_updated_at();

create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  label text not null default 'Home' check (char_length(label) <= 40),
  recipient_name text not null check (char_length(recipient_name) between 1 and 120),
  phone text not null check (char_length(phone) between 5 and 30),
  address_line text not null check (char_length(address_line) between 3 and 300),
  city text not null check (char_length(city) between 1 and 80),
  postal_code text not null default '' check (char_length(postal_code) <= 20),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index addresses_user_idx on public.addresses (user_id);
create trigger addresses_updated_at before update on public.addresses
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------- store settings -
create table public.store_settings (
  id int primary key default 1 check (id = 1),
  store_name text not null default 'Hamza Fabrics',
  contact_email text not null default '',
  contact_phone text not null default '',
  whatsapp_number text not null default '',
  contact_address text not null default '',
  bank_name text not null default '',
  bank_account_title text not null default '',
  bank_account_number text not null default '',
  bank_iban text not null default '',
  bank_instructions text not null default '',
  shipping_flat_rate numeric(12, 2) not null default 0 check (shipping_flat_rate >= 0),
  free_shipping_threshold numeric(12, 2) check (free_shipping_threshold is null or free_shipping_threshold >= 0),
  shipping_policy text not null default '',
  return_policy text not null default '',
  updated_at timestamptz not null default now()
);
insert into public.store_settings (id) values (1) on conflict do nothing;
create trigger store_settings_updated_at before update on public.store_settings
  for each row execute function public.set_updated_at();

-- -------------------------------------------------------------- orders ------
create sequence public.order_number_seq start 1001;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique
    default ('HF-' || nextval('public.order_number_seq')::text),
  user_id uuid not null references auth.users (id) on delete restrict,
  idempotency_key text not null,
  status public.order_status not null default 'pending',
  pricing_tier public.pricing_tier not null,
  -- Snapshot of customer and delivery details at the time of the order.
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  delivery_address text not null,
  delivery_city text not null,
  delivery_postal_code text not null default '',
  delivery_instructions text not null default '',
  subtotal numeric(12, 2) not null check (subtotal >= 0),
  shipping_amount numeric(12, 2) not null check (shipping_amount >= 0),
  total numeric(12, 2) not null check (total >= 0),
  payment_method public.payment_method not null,
  payment_status public.payment_status not null default 'pending',
  stock_restored boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);
create index orders_user_idx on public.orders (user_id, created_at desc);
create index orders_status_idx on public.orders (status);
create trigger orders_updated_at before update on public.orders
  for each row execute function public.set_updated_at();

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  variant_id uuid references public.product_variants (id) on delete set null,
  -- Snapshots so history survives product edits and deletions.
  product_name text not null,
  color_name text not null,
  quantity int not null check (quantity >= 1),
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  line_total numeric(12, 2) not null check (line_total >= 0)
);
create index order_items_order_idx on public.order_items (order_id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  method public.payment_method not null,
  status public.payment_status not null default 'pending',
  amount numeric(12, 2) not null check (amount >= 0),
  -- Manual bank transfer evidence (private `payment-receipts` bucket).
  receipt_path text,
  transfer_reference text,
  submitted_at timestamptz,
  verified_by uuid references auth.users (id) on delete set null,
  verified_at timestamptz,
  -- Reserved for future gateways (Safepay, PayFast, JazzCash, Easypaisa).
  provider text,
  provider_reference text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payments_order_idx on public.payments (order_id);
create trigger payments_updated_at before update on public.payments
  for each row execute function public.set_updated_at();

-- --------------------------------------------------- wholesale applications -
create table public.wholesale_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  business_name text not null check (char_length(business_name) between 1 and 160),
  business_city text not null default '',
  business_phone text not null default '',
  tax_number text not null default '',
  message text not null default '' check (char_length(message) <= 1000),
  status public.application_status not null default 'pending',
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index wholesale_applications_user_idx on public.wholesale_applications (user_id);
create unique index wholesale_one_pending_per_user
  on public.wholesale_applications (user_id) where status = 'pending';
