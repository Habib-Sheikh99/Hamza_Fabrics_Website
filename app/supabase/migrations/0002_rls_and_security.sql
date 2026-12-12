-- =============================================================================
-- Hamza Fabrics - 0002 security helpers, triggers, RLS policies and grants
-- Run AFTER 0001_schema.sql.
--
-- Security model
--  * Every table has Row Level Security enabled. RLS is never disabled.
--  * Privileges are revoked from anon/authenticated and re-granted per table
--    and, where it matters, per COLUMN (e.g. customers can update only
--    full_name and phone on their own profile).
--  * Orders, payments, stock and wholesale approval can only be changed through
--    SECURITY DEFINER functions (0003) that re-check ownership/admin rights and
--    recompute prices on the server.
-- =============================================================================

-- ------------------------------------------------------------ helpers -------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin' and p.is_active
  );
$$;

create or replace function public.is_approved_wholesale()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.wholesale_status = 'approved' and p.is_active
  );
$$;

-- --------------------------------------------- profile auto-creation ---------
-- Role and wholesale status always start as customer / none. Signup metadata
-- can never set them.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120),
    left(coalesce(new.raw_user_meta_data ->> 'phone', ''), 30)
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- A new wholesale application marks the profile as pending.
create or replace function public.handle_wholesale_application()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set wholesale_status = 'pending' where id = new.user_id;
  return new;
end;
$$;

create trigger on_wholesale_application_created
  after insert on public.wholesale_applications
  for each row execute function public.handle_wholesale_application();

-- ------------------------------------------------------ reset privileges ----
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;

grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_approved_wholesale() to anon, authenticated;

-- ----------------------------------------------------------- enable RLS ----
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.collections enable row level security;
alter table public.products enable row level security;
alter table public.product_wholesale_terms enable row level security;
alter table public.product_collections enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_images enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.addresses enable row level security;
alter table public.store_settings enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.wholesale_applications enable row level security;

-- ------------------------------------------------------------ profiles ------
grant select on public.profiles to authenticated;
-- Column-level grant: customers can never touch role, wholesale_status or is_active.
grant update (full_name, phone) on public.profiles to authenticated;

create policy "profiles: read own" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "profiles: admin read all" on public.profiles
  for select to authenticated using ((select public.is_admin()));
create policy "profiles: update own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- ------------------------------------------------ public catalogue (read) ---
grant select on public.categories, public.collections to anon, authenticated;
grant insert, update, delete on public.categories, public.collections to authenticated;

create policy "categories: public read" on public.categories
  for select to anon, authenticated using (true);
create policy "categories: admin write" on public.categories
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "collections: public read" on public.collections
  for select to anon, authenticated using (true);
create policy "collections: admin write" on public.collections
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

grant select on public.products, public.product_collections,
  public.product_variants, public.product_images to anon, authenticated;
grant insert, update, delete on public.products, public.product_collections,
  public.product_variants, public.product_images to authenticated;

create policy "products: public read published" on public.products
  for select to anon, authenticated using (status = 'published');
create policy "products: admin all" on public.products
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "product_collections: public read" on public.product_collections
  for select to anon, authenticated
  using (exists (select 1 from public.products p
                 where p.id = product_id and p.status = 'published'));
create policy "product_collections: admin all" on public.product_collections
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "variants: public read published" on public.product_variants
  for select to anon, authenticated
  using (exists (select 1 from public.products p
                 where p.id = product_id and p.status = 'published'));
create policy "variants: admin all" on public.product_variants
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "images: public read published" on public.product_images
  for select to anon, authenticated
  using (exists (select 1 from public.products p
                 where p.id = product_id and p.status = 'published'));
create policy "images: admin all" on public.product_images
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Wholesale prices are visible only to approved wholesale customers and admins.
grant select on public.product_wholesale_terms to authenticated;
grant insert, update, delete on public.product_wholesale_terms to authenticated;

create policy "wholesale terms: approved or admin read" on public.product_wholesale_terms
  for select to authenticated
  using (
    (select public.is_admin())
    or ((select public.is_approved_wholesale())
        and exists (select 1 from public.products p
                    where p.id = product_id and p.status = 'published'))
  );
create policy "wholesale terms: admin write" on public.product_wholesale_terms
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- ------------------------------------------------------- carts / addresses --
grant select, insert, update, delete on public.carts, public.cart_items, public.addresses to authenticated;

create policy "carts: own" on public.carts
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "cart_items: own" on public.cart_items
  for all to authenticated
  using (exists (select 1 from public.carts c
                 where c.id = cart_id and c.user_id = (select auth.uid())))
  with check (exists (select 1 from public.carts c
                      where c.id = cart_id and c.user_id = (select auth.uid())));

create policy "addresses: own" on public.addresses
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ------------------------------------------------------- store settings -----
-- Bank details are NOT public: customers get them through get_bank_details().
grant select, update on public.store_settings to authenticated;

create policy "store_settings: admin read" on public.store_settings
  for select to authenticated using ((select public.is_admin()));
create policy "store_settings: admin update" on public.store_settings
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---------------------------------------------------- orders / payments -----
-- Read-only for customers. There is deliberately NO insert/update/delete grant:
-- orders are created and changed only through SECURITY DEFINER functions.
grant select on public.orders, public.order_items, public.payments to authenticated;

create policy "orders: own read" on public.orders
  for select to authenticated using (user_id = (select auth.uid()));
create policy "orders: admin read" on public.orders
  for select to authenticated using ((select public.is_admin()));

create policy "order_items: own read" on public.order_items
  for select to authenticated
  using (exists (select 1 from public.orders o
                 where o.id = order_id and o.user_id = (select auth.uid())));
create policy "order_items: admin read" on public.order_items
  for select to authenticated using ((select public.is_admin()));

create policy "payments: own read" on public.payments
  for select to authenticated
  using (exists (select 1 from public.orders o
                 where o.id = order_id and o.user_id = (select auth.uid())));
create policy "payments: admin read" on public.payments
  for select to authenticated using ((select public.is_admin()));

-- --------------------------------------------- wholesale applications -------
grant select on public.wholesale_applications to authenticated;
-- Column-level insert grant: status/reviewed_* cannot be supplied by customers.
grant insert (user_id, business_name, business_city, business_phone, tax_number, message)
  on public.wholesale_applications to authenticated;

create policy "wholesale apps: own read" on public.wholesale_applications
  for select to authenticated using (user_id = (select auth.uid()));
create policy "wholesale apps: admin read" on public.wholesale_applications
  for select to authenticated using ((select public.is_admin()));
create policy "wholesale apps: own insert" on public.wholesale_applications
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.profiles p
                where p.id = (select auth.uid())
                  and p.is_active
                  and p.wholesale_status in ('none', 'rejected'))
  );
