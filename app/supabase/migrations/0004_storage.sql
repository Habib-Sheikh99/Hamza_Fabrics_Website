-- =============================================================================
-- Hamza Fabrics - 0004 storage buckets and storage policies
-- Run AFTER 0003_business_functions.sql.
--
-- Creates two buckets (idempotent) and their access policies:
--   product-images    PUBLIC read, admin-only write. Images only, max 5 MB.
--   payment-receipts  PRIVATE. Customers can upload/read only inside their own
--                     folder  <user-id>/...  ; admins can read everything.
-- If you prefer the Dashboard (Storage > New bucket) see docs/SETUP.md; the
-- policies below are still required either way.
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('product-images', 'product-images', true, 5242880,
   array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('payment-receipts', 'payment-receipts', false, 5242880,
   array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ---------------------------------------------------------- product-images --
create policy "product-images: admin insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-images' and (select public.is_admin()));

create policy "product-images: admin update" on storage.objects
  for update to authenticated
  using (bucket_id = 'product-images' and (select public.is_admin()))
  with check (bucket_id = 'product-images' and (select public.is_admin()));

create policy "product-images: admin delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'product-images' and (select public.is_admin()));

-- ------------------------------------------------------- payment-receipts ---
create policy "receipts: customer upload to own folder" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'payment-receipts'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "receipts: customer read own" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'payment-receipts'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "receipts: admin read all" on storage.objects
  for select to authenticated
  using (bucket_id = 'payment-receipts' and (select public.is_admin()));

create policy "receipts: admin delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'payment-receipts' and (select public.is_admin()));
