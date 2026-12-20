-- =============================================================================
-- Hamza Fabrics - 0003 business functions (orders, inventory, payments, admin)
-- Run AFTER 0002_rls_and_security.sql.
--
-- Every function is SECURITY DEFINER with an empty search_path and re-checks
-- auth.uid() / is_admin() itself. The browser never supplies prices: they are
-- read from the database inside create_order().
-- Error messages that start with "HF:" are safe to show to customers.
-- =============================================================================

-- ------------------------------------------------ public store information --
create or replace function public.get_public_store_settings()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'store_name', s.store_name,
    'contact_email', s.contact_email,
    'contact_phone', s.contact_phone,
    'whatsapp_number', s.whatsapp_number,
    'contact_address', s.contact_address,
    'shipping_flat_rate', s.shipping_flat_rate,
    'free_shipping_threshold', s.free_shipping_threshold,
    'shipping_policy', s.shipping_policy,
    'return_policy', s.return_policy
  )
  from public.store_settings s where s.id = 1;
$$;

-- Bank details are shown only to signed-in customers (checkout / order page).
create or replace function public.get_bank_details()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'bank_name', s.bank_name,
    'account_title', s.bank_account_title,
    'account_number', s.bank_account_number,
    'iban', s.bank_iban,
    'instructions', s.bank_instructions
  )
  from public.store_settings s
  where s.id = 1 and auth.uid() is not null;
$$;

-- ------------------------------------------------------------ create_order --
create or replace function public.create_order(
  p_items jsonb,
  p_customer_name text,
  p_customer_email text,
  p_customer_phone text,
  p_address text,
  p_city text,
  p_postal_code text,
  p_instructions text,
  p_payment_method public.payment_method,
  p_idempotency_key text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles%rowtype;
  v_tier public.pricing_tier;
  v_settings public.store_settings%rowtype;
  v_existing uuid;
  v_lines jsonb := '[]'::jsonb;
  v_subtotal numeric(12, 2) := 0;
  v_shipping numeric(12, 2);
  v_total numeric(12, 2);
  v_order_id uuid;
  v_unit numeric(12, 2);
  v_line_total numeric(12, 2);
  v_product_qty int;
  v_terms public.product_wholesale_terms%rowtype;
  r record;
  l jsonb;
begin
  if v_uid is null then
    raise exception 'HF: Please sign in to place an order.';
  end if;

  select * into v_profile from public.profiles where id = v_uid;
  if not found or not v_profile.is_active then
    raise exception 'HF: Your account cannot place orders. Please contact us.';
  end if;

  if p_payment_method not in ('cod', 'bank_transfer') then
    raise exception 'HF: This payment method is not available yet.';
  end if;

  if p_idempotency_key is null or char_length(p_idempotency_key) not between 8 and 100 then
    raise exception 'HF: Invalid request. Please refresh and try again.';
  end if;

  -- Duplicate submission (double click / retry): return the original order.
  select id into v_existing from public.orders
   where user_id = v_uid and idempotency_key = p_idempotency_key;
  if found then
    return v_existing;
  end if;

  if char_length(btrim(coalesce(p_customer_name, ''))) not between 2 and 120
     or char_length(btrim(coalesce(p_customer_phone, ''))) not between 7 and 30
     or char_length(btrim(coalesce(p_customer_email, ''))) not between 5 and 200
     or char_length(btrim(coalesce(p_address, ''))) not between 5 and 300
     or char_length(btrim(coalesce(p_city, ''))) not between 2 and 80
     or char_length(coalesce(p_postal_code, '')) > 20
     or char_length(coalesce(p_instructions, '')) > 500 then
    raise exception 'HF: Please check your delivery details.';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 100 then
    raise exception 'HF: Your cart is empty.';
  end if;

  select * into v_settings from public.store_settings where id = 1;
  v_tier := case when v_profile.wholesale_status = 'approved'
                 then 'wholesale'::public.pricing_tier
                 else 'retail'::public.pricing_tier end;

  -- Lock variant rows in a stable order (prevents deadlocks and overselling).
  for r in
    select (e ->> 'variant_id')::uuid as variant_id,
           sum((e ->> 'quantity')::int) as qty
      from jsonb_array_elements(p_items) e
     group by 1
     order by 1
  loop
    declare
      v_variant public.product_variants%rowtype;
      v_product public.products%rowtype;
    begin
      if r.qty is null or r.qty < 1 or r.qty > 100000 then
        raise exception 'HF: Invalid quantity in your cart.';
      end if;

      select * into v_variant from public.product_variants
       where id = r.variant_id for update;
      if not found then
        raise exception 'HF: An item in your cart is no longer available.';
      end if;

      select * into v_product from public.products where id = v_variant.product_id;
      if not found or v_product.status <> 'published' or v_product.retail_price is null then
        raise exception 'HF: % is no longer available.', coalesce(v_product.name, 'An item');
      end if;

      if v_variant.stock_suits < r.qty then
        raise exception 'HF: Only % suit(s) of % (%) are in stock.',
          v_variant.stock_suits, v_product.name, v_variant.color_name;
      end if;

      v_unit := v_product.retail_price;

      if v_tier = 'wholesale' then
        select * into v_terms from public.product_wholesale_terms
         where product_id = v_product.id;
        if found then
          select coalesce(sum((e ->> 'quantity')::int), 0) into v_product_qty
            from jsonb_array_elements(p_items) e
            join public.product_variants pv on pv.id = (e ->> 'variant_id')::uuid
           where pv.product_id = v_product.id;
          if v_product_qty < v_terms.min_wholesale_qty then
            raise exception 'HF: Wholesale orders of % require at least % suits (you have %).',
              v_product.name, v_terms.min_wholesale_qty, v_product_qty;
          end if;
          v_unit := v_terms.wholesale_price;
        end if;
      end if;

      v_line_total := v_unit * r.qty;
      v_subtotal := v_subtotal + v_line_total;
      v_lines := v_lines || jsonb_build_object(
        'product_id', v_product.id,
        'variant_id', v_variant.id,
        'product_name', v_product.name,
        'color_name', v_variant.color_name,
        'quantity', r.qty,
        'unit_price', v_unit,
        'line_total', v_line_total
      );
    end;
  end loop;

  v_shipping := case
    when v_settings.free_shipping_threshold is not null
         and v_subtotal >= v_settings.free_shipping_threshold then 0
    else v_settings.shipping_flat_rate
  end;
  v_total := v_subtotal + v_shipping;

  insert into public.orders (
    user_id, idempotency_key, pricing_tier,
    customer_name, customer_email, customer_phone,
    delivery_address, delivery_city, delivery_postal_code, delivery_instructions,
    subtotal, shipping_amount, total, payment_method
  ) values (
    v_uid, p_idempotency_key, v_tier,
    btrim(p_customer_name), btrim(p_customer_email), btrim(p_customer_phone),
    btrim(p_address), btrim(p_city), btrim(coalesce(p_postal_code, '')), btrim(coalesce(p_instructions, '')),
    v_subtotal, v_shipping, v_total, p_payment_method
  ) returning id into v_order_id;

  for l in select * from jsonb_array_elements(v_lines)
  loop
    insert into public.order_items (
      order_id, product_id, variant_id, product_name, color_name,
      quantity, unit_price, line_total
    ) values (
      v_order_id, (l ->> 'product_id')::uuid, (l ->> 'variant_id')::uuid,
      l ->> 'product_name', l ->> 'color_name',
      (l ->> 'quantity')::int, (l ->> 'unit_price')::numeric, (l ->> 'line_total')::numeric
    );

    update public.product_variants
       set stock_suits = stock_suits - (l ->> 'quantity')::int
     where id = (l ->> 'variant_id')::uuid;
  end loop;

  insert into public.payments (order_id, method, status, amount)
  values (v_order_id, p_payment_method, 'pending', v_total);

  delete from public.cart_items
   where cart_id in (select id from public.carts where user_id = v_uid);

  return v_order_id;
end;
$$;

-- ----------------------------------------------------- cart price preview ---
-- Returns the server-calculated price for each cart line so the cart page never
-- relies on client-side prices. Mirrors the pricing rules in create_order().
create or replace function public.get_cart_pricing()
returns table (
  cart_item_id uuid,
  variant_id uuid,
  product_id uuid,
  product_name text,
  product_slug text,
  color_name text,
  color_hex text,
  quantity int,
  stock_suits int,
  unit_price numeric,
  line_total numeric,
  tier public.pricing_tier,
  min_wholesale_qty int,
  is_available boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  with me as (
    select p.wholesale_status = 'approved' as is_wholesale
      from public.profiles p where p.id = auth.uid() and p.is_active
  ),
  lines as (
    select ci.id as cart_item_id, v.id as variant_id, p.id as product_id,
           p.name as product_name, p.slug as product_slug,
           v.color_name, v.color_hex, ci.quantity, v.stock_suits,
           p.retail_price, p.status, t.wholesale_price, t.min_wholesale_qty,
           sum(ci.quantity) over (partition by p.id) as product_qty
      from public.carts c
      join public.cart_items ci on ci.cart_id = c.id
      join public.product_variants v on v.id = ci.variant_id
      join public.products p on p.id = v.product_id
      left join public.product_wholesale_terms t on t.product_id = p.id
     where c.user_id = auth.uid()
  )
  select l.cart_item_id, l.variant_id, l.product_id, l.product_name, l.product_slug,
         l.color_name, l.color_hex, l.quantity, l.stock_suits,
         case when coalesce(me.is_wholesale, false) and l.wholesale_price is not null
              then l.wholesale_price else l.retail_price end as unit_price,
         case when coalesce(me.is_wholesale, false) and l.wholesale_price is not null
              then l.wholesale_price else l.retail_price end * l.quantity as line_total,
         case when coalesce(me.is_wholesale, false) and l.wholesale_price is not null
              then 'wholesale'::public.pricing_tier else 'retail'::public.pricing_tier end as tier,
         case when coalesce(me.is_wholesale, false) then l.min_wholesale_qty end as min_wholesale_qty,
         (l.status = 'published' and l.retail_price is not null and l.stock_suits >= l.quantity) as is_available
    from lines l
    left join me on true
   order by l.product_name, l.color_name;
$$;

-- ------------------------------------------------------- order lifecycle ----
-- Restores stock once per order. Caller must already hold the order row lock.
create or replace function public.restore_order_stock(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  i record;
begin
  if exists (select 1 from public.orders where id = p_order_id and stock_restored) then
    return;
  end if;

  for i in
    select variant_id, quantity from public.order_items
     where order_id = p_order_id and variant_id is not null
     order by variant_id
  loop
    update public.product_variants
       set stock_suits = stock_suits + i.quantity
     where id = i.variant_id;
  end loop;

  update public.orders set stock_restored = true where id = p_order_id;
end;
$$;

create or replace function public.customer_cancel_order(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  o public.orders%rowtype;
begin
  select * into o from public.orders
   where id = p_order_id and user_id = auth.uid() for update;
  if not found then
    raise exception 'HF: Order not found.';
  end if;
  if o.status <> 'pending' or o.payment_status not in ('pending', 'awaiting_verification') then
    raise exception 'HF: This order can no longer be cancelled online. Please contact us.';
  end if;

  perform public.restore_order_stock(o.id);
  update public.orders set status = 'cancelled', payment_status = 'cancelled' where id = o.id;
  update public.payments set status = 'cancelled' where order_id = o.id and status in ('pending', 'awaiting_verification');
end;
$$;

create or replace function public.admin_set_order_status(
  p_order_id uuid,
  p_status public.order_status
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  o public.orders%rowtype;
begin
  if not public.is_admin() then
    raise exception 'HF: Not authorised.';
  end if;

  select * into o from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'HF: Order not found.';
  end if;
  if o.status = 'cancelled' and p_status <> 'cancelled' then
    raise exception 'HF: A cancelled order cannot be re-opened. Create a new order instead.';
  end if;

  if p_status = 'cancelled' then
    perform public.restore_order_stock(o.id);
    update public.orders
       set status = 'cancelled',
           payment_status = case when payment_status in ('pending', 'awaiting_verification')
                                 then 'cancelled'::public.payment_status else payment_status end
     where id = o.id;
    update public.payments set status = 'cancelled'
     where order_id = o.id and status in ('pending', 'awaiting_verification');
  else
    update public.orders set status = p_status where id = o.id;
  end if;
end;
$$;

create or replace function public.admin_set_payment_status(
  p_order_id uuid,
  p_status public.payment_status
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  o public.orders%rowtype;
begin
  if not public.is_admin() then
    raise exception 'HF: Not authorised.';
  end if;

  select * into o from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'HF: Order not found.';
  end if;
  if o.status = 'cancelled' and p_status = 'paid' then
    raise exception 'HF: A cancelled order cannot be marked as paid.';
  end if;

  update public.orders set payment_status = p_status where id = o.id;
  update public.payments
     set status = p_status,
         verified_by = case when p_status = 'paid' then auth.uid() else verified_by end,
         verified_at = case when p_status = 'paid' then now() else verified_at end
   where id = (select id from public.payments where order_id = o.id order by created_at desc limit 1);

  -- A verified payment on a brand-new order confirms it.
  if p_status = 'paid' and o.status = 'pending' then
    update public.orders set status = 'confirmed' where id = o.id;
  end if;
end;
$$;

-- ------------------------------------------------------- bank transfers -----
create or replace function public.submit_payment_receipt(
  p_order_id uuid,
  p_receipt_path text,
  p_reference text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  o public.orders%rowtype;
begin
  select * into o from public.orders
   where id = p_order_id and user_id = auth.uid() for update;
  if not found then
    raise exception 'HF: Order not found.';
  end if;
  if o.payment_method <> 'bank_transfer' then
    raise exception 'HF: This order is not a bank transfer order.';
  end if;
  if o.status = 'cancelled' or o.payment_status not in ('pending', 'awaiting_verification', 'failed') then
    raise exception 'HF: Payment details can no longer be submitted for this order.';
  end if;
  -- Receipts must live in the customer''s own folder of the private bucket.
  if p_receipt_path is null
     or p_receipt_path not like (auth.uid()::text || '/%')
     or char_length(p_receipt_path) > 300
     or p_receipt_path like '%..%' then
    raise exception 'HF: Invalid receipt upload.';
  end if;
  if char_length(coalesce(p_reference, '')) > 120 then
    raise exception 'HF: Transfer reference is too long.';
  end if;

  update public.payments
     set receipt_path = p_receipt_path,
         transfer_reference = nullif(btrim(coalesce(p_reference, '')), ''),
         submitted_at = now(),
         status = 'awaiting_verification'
   where id = (select id from public.payments where order_id = o.id order by created_at desc limit 1);

  update public.orders set payment_status = 'awaiting_verification' where id = o.id;
end;
$$;

-- --------------------------------------------------- admin: customers -------
create or replace function public.admin_review_wholesale(
  p_application_id uuid,
  p_approve boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  a public.wholesale_applications%rowtype;
begin
  if not public.is_admin() then
    raise exception 'HF: Not authorised.';
  end if;

  select * into a from public.wholesale_applications
   where id = p_application_id for update;
  if not found or a.status <> 'pending' then
    raise exception 'HF: Application not found or already reviewed.';
  end if;

  update public.wholesale_applications
     set status = case when p_approve then 'approved'::public.application_status
                       else 'rejected'::public.application_status end,
         reviewed_by = auth.uid(),
         reviewed_at = now()
   where id = a.id;

  update public.profiles
     set wholesale_status = case when p_approve then 'approved'::public.wholesale_status
                                 else 'rejected'::public.wholesale_status end
   where id = a.user_id;
end;
$$;

create or replace function public.admin_set_customer_active(
  p_user_id uuid,
  p_active boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'HF: Not authorised.';
  end if;
  if p_user_id = auth.uid() then
    raise exception 'HF: You cannot change your own account status.';
  end if;
  update public.profiles set is_active = p_active where id = p_user_id;
end;
$$;

-- Lists customers with their e-mail (auth.users is not readable by clients).
create or replace function public.admin_list_customers()
returns table (
  id uuid,
  email text,
  full_name text,
  phone text,
  role public.app_role,
  wholesale_status public.wholesale_status,
  is_active boolean,
  created_at timestamptz,
  order_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'HF: Not authorised.';
  end if;
  return query
    select p.id, u.email::text, p.full_name, p.phone, p.role, p.wholesale_status,
           p.is_active, p.created_at,
           (select count(*) from public.orders o where o.user_id = p.id)
      from public.profiles p
      join auth.users u on u.id = p.id
     order by p.created_at desc;
end;
$$;

create or replace function public.admin_dashboard_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'HF: Not authorised.';
  end if;
  return jsonb_build_object(
    'total_orders', (select count(*) from public.orders),
    'total_revenue', (select coalesce(sum(total), 0) from public.orders
                       where payment_status = 'paid' and status <> 'cancelled'),
    'pending_orders', (select count(*) from public.orders where status = 'pending'),
    'completed_orders', (select count(*) from public.orders where status = 'delivered'),
    'total_customers', (select count(*) from public.profiles where role = 'customer'),
    'low_stock_variants', (select count(*) from public.product_variants v
                             join public.products p on p.id = v.product_id
                            where p.status <> 'archived'
                              and v.stock_suits <= v.low_stock_threshold),
    'pending_wholesale', (select count(*) from public.wholesale_applications
                           where status = 'pending')
  );
end;
$$;

-- --------------------------------------------------------------- grants -----
-- Functions default to EXECUTE for PUBLIC; lock them down explicitly.
revoke execute on function
  public.get_public_store_settings(), public.get_bank_details(),
  public.create_order(jsonb, text, text, text, text, text, text, text, public.payment_method, text),
  public.get_cart_pricing(), public.restore_order_stock(uuid),
  public.customer_cancel_order(uuid),
  public.admin_set_order_status(uuid, public.order_status),
  public.admin_set_payment_status(uuid, public.payment_status),
  public.submit_payment_receipt(uuid, text, text),
  public.admin_review_wholesale(uuid, boolean),
  public.admin_set_customer_active(uuid, boolean),
  public.admin_list_customers(), public.admin_dashboard_stats()
from public, anon, authenticated;

grant execute on function public.get_public_store_settings() to anon, authenticated;
grant execute on function
  public.get_bank_details(),
  public.create_order(jsonb, text, text, text, text, text, text, text, public.payment_method, text),
  public.get_cart_pricing(),
  public.customer_cancel_order(uuid),
  public.admin_set_order_status(uuid, public.order_status),
  public.admin_set_payment_status(uuid, public.payment_status),
  public.submit_payment_receipt(uuid, text, text),
  public.admin_review_wholesale(uuid, boolean),
  public.admin_set_customer_active(uuid, boolean),
  public.admin_list_customers(),
  public.admin_dashboard_stats()
to authenticated;
-- restore_order_stock() is internal: no client role may call it.
