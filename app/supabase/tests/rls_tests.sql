-- =============================================================================
-- Hamza Fabrics - RLS / business-rule test script
-- Run in: Supabase Dashboard > SQL Editor, AFTER migrations 0001-0004.
--
-- The whole script runs inside a transaction that is ROLLED BACK at the end,
-- so it leaves no data behind. Every check prints "PASS ..." as a NOTICE
-- (see the Results/Messages panel). Any failure aborts with "FAIL ...".
-- It simulates: anonymous visitor, two normal customers, a wholesale
-- customer, and an administrator.
-- NOTE: if your project rejects the minimal insert into auth.users below,
-- create two test users in Authentication > Users and adapt the fixtures.
-- =============================================================================

begin;

do $tests$
declare
  a uuid := gen_random_uuid();      -- customer A (later approved wholesale)
  b uuid := gen_random_uuid();      -- customer B
  adm uuid := gen_random_uuid();    -- administrator
  pub_id uuid;
  draft_id uuid;
  var_id uuid;
  order_a uuid;
  n int;
  s int;
  tot numeric;
  app_id uuid;
begin
  ----------------------------------------------------------------- fixtures --
  insert into auth.users (id, email) values
    (a, 'test-a@example.invalid'), (b, 'test-b@example.invalid'), (adm, 'test-admin@example.invalid');
  update public.profiles set role = 'admin' where id = adm;

  insert into public.products (name, slug, retail_price, status)
    values ('T Published', 't-published', 1000, 'published') returning id into pub_id;
  insert into public.products (name, slug, status)
    values ('T Draft', 't-draft', 'draft') returning id into draft_id;
  insert into public.product_variants (product_id, color_name, stock_suits)
    values (pub_id, 'Black', 50) returning id into var_id;
  insert into public.product_variants (product_id, color_name, stock_suits)
    values (draft_id, 'Black', 5);
  insert into public.product_wholesale_terms (product_id, wholesale_price, min_wholesale_qty)
    values (pub_id, 800, 10);
  update public.store_settings
     set shipping_flat_rate = 250, free_shipping_threshold = null,
         bank_account_number = 'SECRET-ACCOUNT-123' where id = 1;

  ------------------------------------------------------------- anonymous -----
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  execute 'set local role anon';

  select count(*) into n from public.products where slug = 't-published';
  if n <> 1 then raise exception 'FAIL anon should see published product'; end if;
  select count(*) into n from public.products where slug = 't-draft';
  if n <> 0 then raise exception 'FAIL anon must NOT see draft product'; end if;
  select count(*) into n from public.product_variants where product_id = draft_id;
  if n <> 0 then raise exception 'FAIL anon must NOT see draft variants'; end if;
  raise notice 'PASS anon reads published catalogue only';

  begin
    perform 1 from public.product_wholesale_terms limit 1;
    raise exception 'FAIL anon read wholesale terms';
  exception when insufficient_privilege then raise notice 'PASS anon cannot read wholesale prices'; end;

  begin
    perform 1 from public.store_settings limit 1;
    raise exception 'FAIL anon read store_settings (bank details)';
  exception when insufficient_privilege then raise notice 'PASS anon cannot read store_settings'; end;

  begin
    perform 1 from public.orders limit 1;
    raise exception 'FAIL anon read orders';
  exception when insufficient_privilege then raise notice 'PASS anon cannot read orders'; end;

  begin
    insert into public.products (name, slug) values ('Evil', 'evil');
    raise exception 'FAIL anon inserted a product';
  exception when insufficient_privilege then raise notice 'PASS anon cannot write products'; end;

  begin
    perform public.create_order('[]'::jsonb, 'x', 'x', 'x', 'x', 'x', '', '', 'cod', 'anon-key-00000');
    raise exception 'FAIL anon called create_order';
  exception when insufficient_privilege then raise notice 'PASS anon cannot call create_order'; end;

  execute 'reset role';

  ---------------------------------------------------------- customer A -------
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  select count(*) into n from public.profiles;
  if n <> 1 then raise exception 'FAIL customer should see only own profile (saw %)', n; end if;
  raise notice 'PASS customer sees only own profile';

  begin
    update public.profiles set role = 'admin' where id = a;
    raise exception 'FAIL customer escalated to admin';
  exception when insufficient_privilege then raise notice 'PASS customer cannot change own role'; end;

  begin
    update public.profiles set wholesale_status = 'approved' where id = a;
    raise exception 'FAIL customer self-approved wholesale';
  exception when insufficient_privilege then raise notice 'PASS customer cannot self-approve wholesale'; end;

  update public.profiles set full_name = 'Customer A' where id = a;
  raise notice 'PASS customer can update own name';

  select count(*) into n from public.product_wholesale_terms;
  if n <> 0 then raise exception 'FAIL retail customer sees wholesale terms'; end if;
  raise notice 'PASS retail customer cannot see wholesale prices';

  select count(*) into n from public.store_settings;
  if n <> 0 then raise exception 'FAIL customer read store_settings directly'; end if;
  raise notice 'PASS customer cannot read raw store_settings (bank details)';

  begin
    insert into public.orders (user_id, idempotency_key, pricing_tier, customer_name, customer_email,
      customer_phone, delivery_address, delivery_city, subtotal, shipping_amount, total, payment_method)
    values (a, 'direct-insert-1', 'retail', 'x', 'x', 'x', 'x', 'x', 1, 0, 1, 'cod');
    raise exception 'FAIL customer inserted order directly (price tampering possible)';
  exception when insufficient_privilege then raise notice 'PASS customer cannot insert orders directly'; end;

  update public.product_variants set stock_suits = 9999 where id = var_id;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL customer changed stock'; end if;
  raise notice 'PASS customer cannot change stock';

  -- Retail order: 2 suits x 1000 + 250 shipping = 2250.
  order_a := public.create_order(
    jsonb_build_array(jsonb_build_object('variant_id', var_id, 'quantity', 2)),
    'Customer A', 'a@example.invalid', '03001234567', 'House 1, Street 2', 'Lahore', '54000', '',
    'cod', 'test-key-order-a-1');
  select total into tot from public.orders where id = order_a;
  if tot <> 2250 then raise exception 'FAIL retail total expected 2250 got %', tot; end if;
  raise notice 'PASS retail order priced server-side (2 x 1000 + 250 shipping = %)', tot;

  if public.create_order(
       jsonb_build_array(jsonb_build_object('variant_id', var_id, 'quantity', 2)),
       'Customer A', 'a@example.invalid', '03001234567', 'House 1, Street 2', 'Lahore', '54000', '',
       'cod', 'test-key-order-a-1') <> order_a then
    raise exception 'FAIL duplicate submission created a second order';
  end if;
  raise notice 'PASS duplicate submission is idempotent';

  begin
    perform public.create_order(
      jsonb_build_array(jsonb_build_object('variant_id', var_id, 'quantity', 1000)),
      'Customer A', 'a@example.invalid', '03001234567', 'House 1, Street 2', 'Lahore', '', '',
      'cod', 'test-key-oversell-1');
    raise exception 'FAIL oversell allowed';
  exception when raise_exception then
    if sqlerrm like 'HF:%' then raise notice 'PASS cannot order more than stock';
    else raise; end if;
  end;

  begin
    perform public.admin_set_order_status(order_a, 'confirmed');
    raise exception 'FAIL customer changed order status';
  exception when raise_exception then
    if sqlerrm like 'HF:%' then raise notice 'PASS customer cannot call admin_set_order_status';
    else raise; end if;
  end;

  begin
    perform public.admin_set_payment_status(order_a, 'paid');
    raise exception 'FAIL customer marked own order paid';
  exception when raise_exception then
    if sqlerrm like 'HF:%' then raise notice 'PASS customer cannot mark order paid';
    else raise; end if;
  end;

  execute 'reset role';
  select stock_suits into s from public.product_variants where id = var_id;
  if s <> 48 then raise exception 'FAIL stock should be 48 after ordering 2 (is %)', s; end if;
  raise notice 'PASS stock decremented safely (50 -> %)', s;

  ---------------------------------------------------------- customer B -------
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  select count(*) into n from public.orders;
  if n <> 0 then raise exception 'FAIL customer B can see other orders'; end if;
  select count(*) into n from public.order_items;
  if n <> 0 then raise exception 'FAIL customer B can see other order items'; end if;
  select count(*) into n from public.payments;
  if n <> 0 then raise exception 'FAIL customer B can see other payments'; end if;
  raise notice 'PASS customer B cannot see customer A orders/items/payments';

  begin
    perform public.customer_cancel_order(order_a);
    raise exception 'FAIL customer B cancelled A order';
  exception when raise_exception then
    if sqlerrm like 'HF:%' then raise notice 'PASS customer B cannot cancel A order';
    else raise; end if;
  end;

  begin
    perform public.submit_payment_receipt(order_a, b::text || '/x.png', 'ref');
    raise exception 'FAIL customer B submitted receipt for A order';
  exception when raise_exception then
    if sqlerrm like 'HF:%' then raise notice 'PASS customer B cannot attach receipt to A order';
    else raise; end if;
  end;

  select count(*) into n from public.profiles;
  if n <> 1 then raise exception 'FAIL customer B can see other profiles'; end if;
  raise notice 'PASS customer B cannot read other profiles';

  execute 'reset role';

  ---------------------------------------- wholesale application and approval --
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  insert into public.wholesale_applications (user_id, business_name) values (a, 'A Traders');
  begin
    insert into public.wholesale_applications (user_id, business_name, status) values (a, 'A Traders 2', 'approved');
    raise exception 'FAIL customer inserted pre-approved application';
  exception when insufficient_privilege then raise notice 'PASS customer cannot self-set application status'; end;
  begin
    perform public.admin_review_wholesale((select id from public.wholesale_applications where user_id = a limit 1), true);
    raise exception 'FAIL customer approved own application';
  exception when raise_exception then
    if sqlerrm like 'HF:%' then raise notice 'PASS customer cannot approve own application';
    else raise; end if;
  end;
  execute 'reset role';

  perform set_config('request.jwt.claims', json_build_object('sub', adm, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select id into app_id from public.wholesale_applications where user_id = a limit 1;
  perform public.admin_review_wholesale(app_id, true);
  raise notice 'PASS admin approved wholesale application';

  select count(*) into n from public.orders;
  if n < 1 then raise exception 'FAIL admin cannot see orders'; end if;
  select count(*) into n from public.products where slug = 't-draft';
  if n <> 1 then raise exception 'FAIL admin cannot see draft products'; end if;
  update public.products set featured = true where id = pub_id;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL admin cannot edit products'; end if;
  perform public.admin_dashboard_stats();
  perform 1 from public.admin_list_customers();
  raise notice 'PASS admin can read orders, drafts, edit products, view stats and customers';
  execute 'reset role';

  ------------------------------------------------- approved wholesale (A) -----
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  select count(*) into n from public.product_wholesale_terms;
  if n <> 1 then raise exception 'FAIL approved wholesale should see wholesale terms'; end if;
  raise notice 'PASS approved wholesale customer sees wholesale terms';

  begin
    perform public.create_order(
      jsonb_build_array(jsonb_build_object('variant_id', var_id, 'quantity', 5)),
      'Customer A', 'a@example.invalid', '03001234567', 'House 1, Street 2', 'Lahore', '', '',
      'cod', 'test-key-wholesale-low');
    raise exception 'FAIL wholesale minimum not enforced';
  exception when raise_exception then
    if sqlerrm like 'HF:%' then raise notice 'PASS wholesale minimum quantity enforced (5 < 10)';
    else raise; end if;
  end;

  -- 20 suits x 800 + 250 shipping = 16250.
  order_a := public.create_order(
    jsonb_build_array(jsonb_build_object('variant_id', var_id, 'quantity', 20)),
    'Customer A', 'a@example.invalid', '03001234567', 'House 1, Street 2', 'Lahore', '', '',
    'bank_transfer', 'test-key-wholesale-ok');
  select total into tot from public.orders where id = order_a;
  if tot <> 16250 then raise exception 'FAIL wholesale total expected 16250 got %', tot; end if;
  raise notice 'PASS wholesale order priced at wholesale rate (20 x 800 + 250 = %)', tot;

  perform public.submit_payment_receipt(order_a, a::text || '/receipt.png', 'TXN123');
  select count(*) into n from public.orders where id = order_a and payment_status = 'awaiting_verification';
  if n <> 1 then raise exception 'FAIL receipt submission did not set awaiting_verification'; end if;
  raise notice 'PASS bank-transfer receipt submission';

  perform public.customer_cancel_order(order_a);
  execute 'reset role';
  select stock_suits into s from public.product_variants where id = var_id;
  if s <> 48 then raise exception 'FAIL stock after cancel expected 48 (50-2-20+20) got %', s; end if;
  raise notice 'PASS cancelling restores stock exactly once (stock = %)', s;

  raise notice '=== ALL RLS / BUSINESS-RULE CHECKS PASSED ===';
end;
$tests$;

rollback;
